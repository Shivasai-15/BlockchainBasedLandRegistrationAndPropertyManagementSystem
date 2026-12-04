from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.api.dependencies import require_role
from app.db import get_db
from app.models import (
    ApplicationStatus,
    BlockchainTransactionType,
    Property,
    RegistrationApplication,
    User,
    UserRole,
)
from app.schemas import (
    PropertyCreate,
    PropertyDocumentResponse,
    PropertyResponse,
    PropertyUpdate,
    RegistrationApplicationResponse,
)

router = APIRouter(prefix="/properties", tags=["properties"])
applications_router = APIRouter(prefix="/registration-applications", tags=["registration applications"])


def property_response(property_record: Property) -> PropertyResponse:
    if property_record.application is None:
        raise RuntimeError("Property is missing its registration application")
    registration_transactions = [
        transaction
        for transaction in property_record.blockchain_transactions
        if transaction.transaction_type == BlockchainTransactionType.REGISTRATION
    ]
    latest_registration = max(
        registration_transactions, key=lambda transaction: transaction.created_at, default=None
    )
    return PropertyResponse(
        id=property_record.id,
        title=property_record.title,
        property_type=property_record.property_type,
        address=property_record.address,
        area_sq_meters=float(property_record.area_sq_meters),
        description=property_record.description,
        application_status=property_record.application.status,
        decision_remark=property_record.application.decision_remark,
        created_at=property_record.created_at,
        updated_at=property_record.updated_at,
        blockchain_status=latest_registration.status if latest_registration is not None else None,
        blockchain_transaction_hash=(
            latest_registration.transaction_hash if latest_registration is not None else None
        ),
        verification_token=property_record.verification_token,
        documents=[
            PropertyDocumentResponse(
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
            for document in property_record.documents
        ],
    )


def owned_property_or_404(property_id: UUID, citizen: User, database: Session) -> Property:
    property_record = database.scalar(
        select(Property)
        .options(
            joinedload(Property.application),
            selectinload(Property.documents),
            selectinload(Property.blockchain_transactions),
        )
        .where(Property.id == property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    return property_record


@router.post("", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
def create_property(
    payload: PropertyCreate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> PropertyResponse:
    property_record = Property(owner_id=citizen.id, **payload.model_dump())
    property_record.application = RegistrationApplication(status=ApplicationStatus.DRAFT)
    database.add(property_record)
    database.commit()
    database.refresh(property_record)
    database.refresh(property_record.application)
    return property_response(property_record)


@router.get("", response_model=list[PropertyResponse])
def list_my_properties(
    citizen: User = Depends(require_role(UserRole.CITIZEN)), database: Session = Depends(get_db)
) -> list[PropertyResponse]:
    properties = database.scalars(
        select(Property)
        .options(
            joinedload(Property.application),
            selectinload(Property.documents),
            selectinload(Property.blockchain_transactions),
        )
        .where(Property.owner_id == citizen.id)
        .order_by(Property.created_at.desc())
    ).unique().all()
    return [property_response(property_record) for property_record in properties]


@router.put("/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: UUID,
    payload: PropertyUpdate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> PropertyResponse:
    property_record = owned_property_or_404(property_id, citizen, database)
    if property_record.application.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=409, detail="Submitted properties cannot be edited")
    for field, value in payload.model_dump().items():
        setattr(property_record, field, value)
    database.commit()
    database.refresh(property_record)
    return property_response(property_record)


@router.post("/{property_id}/registration", response_model=RegistrationApplicationResponse)
def submit_registration(
    property_id: UUID,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> RegistrationApplicationResponse:
    property_record = owned_property_or_404(property_id, citizen, database)
    application = property_record.application
    if application.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=409, detail="This registration has already been submitted")
    application.status = ApplicationStatus.SUBMITTED
    application.submitted_at = datetime.now(UTC)
    database.commit()
    database.refresh(application)
    return RegistrationApplicationResponse(
        id=application.id,
        property_id=property_record.id,
        property_title=property_record.title,
        status=application.status,
        submitted_at=application.submitted_at,
        decision_remark=application.decision_remark,
        decided_at=application.decided_at,
        created_at=application.created_at,
    )


@applications_router.get("/mine", response_model=list[RegistrationApplicationResponse])
def list_my_applications(
    citizen: User = Depends(require_role(UserRole.CITIZEN)), database: Session = Depends(get_db)
) -> list[RegistrationApplicationResponse]:
    applications = database.scalars(
        select(RegistrationApplication)
        .join(RegistrationApplication.property)
        .where(Property.owner_id == citizen.id)
        .order_by(RegistrationApplication.created_at.desc())
    ).all()
    return [
        RegistrationApplicationResponse(
            id=application.id,
            property_id=application.property_id,
            property_title=application.property.title,
            status=application.status,
            submitted_at=application.submitted_at,
            decision_remark=application.decision_remark,
            decided_at=application.decided_at,
            created_at=application.created_at,
        )
        for application in applications
    ]
