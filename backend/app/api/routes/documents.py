from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.api.dependencies import get_current_user, require_role
from app.db import get_db
from app.models import (
    ApplicationStatus,
    AuditLog,
    Property,
    PropertyDocument,
    PropertyDocumentType,
    User,
    UserRole,
)
from app.schemas import PropertyDocumentResponse
from app.services import documents as document_service

router = APIRouter(tags=["property documents"])


def document_response(document: PropertyDocument) -> PropertyDocumentResponse:
    return PropertyDocumentResponse(
        id=document.id,
        property_id=document.property_id,
        document_type=document.document_type,
        original_filename=document.original_filename,
        mime_type=document.mime_type,
        size_bytes=document.size_bytes,
        ipfs_cid=document.ipfs_cid,
        encrypted_document_hash=document.encrypted_document_hash,
        uploaded_at=document.uploaded_at,
    )


def accessible_document(document_id: UUID, actor: User, database: Session) -> PropertyDocument:
    document = database.scalar(
        select(PropertyDocument)
        .options(
            joinedload(PropertyDocument.property).joinedload(Property.application),
        )
        .where(PropertyDocument.id == document_id)
    )
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")

    property_record = document.property
    if actor.role == UserRole.CITIZEN and property_record.owner_id == actor.id:
        return document
    application = property_record.application
    if (
        actor.role == UserRole.GOVERNMENT
        and application is not None
        and application.status != ApplicationStatus.DRAFT
    ):
        return document
    raise HTTPException(status_code=404, detail="Document not found")


@router.get(
    "/properties/{property_id}/documents",
    response_model=list[PropertyDocumentResponse],
)
def list_property_documents(
    property_id: UUID,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[PropertyDocumentResponse]:
    property_record = database.scalar(
        select(Property)
        .options(selectinload(Property.documents))
        .where(Property.id == property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    return [
        document_response(document)
        for document in sorted(property_record.documents, key=lambda item: item.uploaded_at)
    ]


@router.post(
    "/properties/{property_id}/documents",
    response_model=PropertyDocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
def upload_property_document(
    property_id: UUID,
    document_type: PropertyDocumentType = Form(...),
    uploaded_file: UploadFile = File(...),
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> PropertyDocumentResponse:
    property_record = database.scalar(
        select(Property)
        .options(joinedload(Property.application))
        .where(Property.id == property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    if property_record.application is None or property_record.application.status not in {
        ApplicationStatus.DRAFT,
        ApplicationStatus.SUBMITTED,
    }:
        raise HTTPException(status_code=409, detail="Documents cannot be added after a final decision")

    upload_limit = min(document_service.MAX_DOCUMENT_SIZE, document_service.settings.document_max_size_bytes)
    file_data = uploaded_file.file.read(upload_limit + 1)
    try:
        filename, mime_type = document_service.validate_document(
            uploaded_file.filename or "",
            uploaded_file.content_type,
            file_data,
        )
        key = document_service.encryption_key()
        encrypted_data = document_service.encrypt_document(file_data, key)
    except document_service.DocumentValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except document_service.EncryptionConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    try:
        cid = document_service.upload_to_ipfs(encrypted_data)
    except document_service.IPFSServiceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    document = PropertyDocument(
        property_id=property_record.id,
        uploaded_by_id=citizen.id,
        document_type=document_type,
        original_filename=filename,
        mime_type=mime_type,
        size_bytes=len(file_data),
        ipfs_cid=cid,
        encrypted_document_hash=document_service.encrypted_hash(encrypted_data),
    )
    database.add(document)
    database.flush()
    database.add(
        AuditLog(
            actor_id=citizen.id,
            action="document_uploaded",
            entity_type="property_document",
            entity_id=document.id,
            details={"property_id": str(property_record.id), "document_type": document_type.value},
        )
    )
    database.commit()
    database.refresh(document)
    return document_response(document)


@router.get(
    "/documents/{document_id}/content",
    responses={200: {"content": {"application/octet-stream": {}}}},
)
def retrieve_property_document(
    document_id: UUID,
    actor: User = Depends(get_current_user),
    database: Session = Depends(get_db),
) -> Response:
    document = accessible_document(document_id, actor, database)
    try:
        encrypted_data = document_service.fetch_from_ipfs(document.ipfs_cid)
    except document_service.IPFSServiceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    if not document_service.verify_encrypted_hash(encrypted_data, document.encrypted_document_hash):
        raise HTTPException(status_code=502, detail="Document integrity verification failed")
    try:
        content = document_service.decrypt_document(encrypted_data, document_service.encryption_key())
    except document_service.EncryptionConfigurationError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except document_service.DocumentIntegrityError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    database.add(
        AuditLog(
            actor_id=actor.id,
            action="document_accessed",
            entity_type="property_document",
            entity_id=document.id,
            details={"property_id": str(document.property_id)},
        )
    )
    database.commit()
    return Response(
        content=content,
        media_type=document.mime_type,
        headers={
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(document.original_filename)}",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
