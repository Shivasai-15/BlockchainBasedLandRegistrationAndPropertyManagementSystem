from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import require_role
from app.db import get_db
from app.models import (
    ApplicationStatus,
    AuditLog,
    Property,
    RegistrationApplication,
    User,
    UserRole,
)
from app.schemas import (
    ApplicationDecision,
    AuditLogResponse,
    GovernmentApplicationResponse,
    PropertyDocumentResponse,
)

router = APIRouter(prefix="/government", tags=["government review"])


def application_response(application: RegistrationApplication) -> GovernmentApplicationResponse:
    property_record = application.property
    owner = property_record.owner
    return GovernmentApplicationResponse(
        id=application.id,
        property_id=property_record.id,
        property_title=property_record.title,
        status=application.status,
        submitted_at=application.submitted_at,
        decision_remark=application.decision_remark,
        decided_at=application.decided_at,
        created_at=application.created_at,
        owner_name=owner.full_name,
        owner_email=owner.email,
        property_type=property_record.property_type,
        address=property_record.address,
        area_sq_meters=float(property_record.area_sq_meters),
        description=property_record.description,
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
            if application.status != ApplicationStatus.DRAFT
        ],
    )


def application_or_404(application_id: UUID, database: Session) -> RegistrationApplication:
    application = database.scalar(
        select(RegistrationApplication)
        .options(
            joinedload(RegistrationApplication.property).joinedload(Property.owner),
            joinedload(RegistrationApplication.property).selectinload(Property.documents),
        )
        .where(RegistrationApplication.id == application_id)
    )
    if application is None:
        raise HTTPException(status_code=404, detail="Registration application not found")
    return application


@router.get("/applications", response_model=list[GovernmentApplicationResponse])
def list_applications(
    status_filter: ApplicationStatus = ApplicationStatus.SUBMITTED,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[GovernmentApplicationResponse]:
    del official
    applications = database.scalars(
        select(RegistrationApplication)
        .options(
            joinedload(RegistrationApplication.property).joinedload(Property.owner),
            joinedload(RegistrationApplication.property).selectinload(Property.documents),
        )
        .where(RegistrationApplication.status == status_filter)
        .order_by(RegistrationApplication.submitted_at.asc())
    ).unique().all()
    return [application_response(application) for application in applications]


@router.get("/applications/{application_id}", response_model=GovernmentApplicationResponse)
def get_application(
    application_id: UUID,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> GovernmentApplicationResponse:
    del official
    return application_response(application_or_404(application_id, database))


@router.post("/applications/{application_id}/decision", response_model=GovernmentApplicationResponse)
def decide_application(
    application_id: UUID,
    payload: ApplicationDecision,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> GovernmentApplicationResponse:
    application = application_or_404(application_id, database)
    if application.status != ApplicationStatus.SUBMITTED:
        raise HTTPException(status_code=409, detail="Only submitted applications can be reviewed")
    application.status = payload.decision
    application.decision_remark = payload.remark.strip()
    application.reviewed_by_id = official.id
    application.decided_at = datetime.now(UTC)
    database.add(
        AuditLog(
            actor_id=official.id,
            action=f"application_{payload.decision}",
            entity_type="registration_application",
            entity_id=application.id,
            details={"property_id": str(application.property_id), "remark": application.decision_remark},
        )
    )
    database.commit()
    database.refresh(application)
    return application_response(application)


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def list_audit_logs(
    official: User = Depends(require_role(UserRole.GOVERNMENT)), database: Session = Depends(get_db)
) -> list[AuditLogResponse]:
    del official
    audit_logs = database.scalars(select(AuditLog).order_by(AuditLog.created_at.desc())).all()
    return [
        AuditLogResponse(
            id=audit_log.id,
            action=audit_log.action,
            entity_type=audit_log.entity_type,
            entity_id=audit_log.entity_id,
            details=audit_log.details,
            created_at=audit_log.created_at,
        )
        for audit_log in audit_logs
    ]
