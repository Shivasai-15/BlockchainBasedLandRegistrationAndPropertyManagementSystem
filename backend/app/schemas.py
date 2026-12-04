from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models import ApplicationStatus, UserRole


class CitizenRegistration(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=320)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if "@" not in email or email.startswith("@") or email.endswith("@"):
            raise ValueError("Enter a valid email address")
        return email


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LogoutResponse(BaseModel):
    message: str


class DashboardResponse(BaseModel):
    role: UserRole
    full_name: str
    generated_at: datetime


class PropertyCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    property_type: str = Field(min_length=3, max_length=60)
    address: str = Field(min_length=10, max_length=500)
    area_sq_meters: float = Field(gt=0, le=100_000_000)
    description: str | None = Field(default=None, max_length=2_000)

    @field_validator("title", "property_type", "address")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        return value.strip() if value and value.strip() else None


class PropertyUpdate(PropertyCreate):
    pass


class PropertyResponse(PropertyCreate):
    id: UUID
    application_status: ApplicationStatus
    decision_remark: str | None
    created_at: datetime
    updated_at: datetime


class RegistrationApplicationResponse(BaseModel):
    id: UUID
    property_id: UUID
    property_title: str
    status: ApplicationStatus
    submitted_at: datetime | None
    decision_remark: str | None
    decided_at: datetime | None
    created_at: datetime


class ApplicationDecision(BaseModel):
    decision: ApplicationStatus
    remark: str = Field(min_length=3, max_length=2_000)

    @field_validator("decision")
    @classmethod
    def allow_only_official_decisions(cls, value: ApplicationStatus) -> ApplicationStatus:
        if value not in {ApplicationStatus.APPROVED, ApplicationStatus.REJECTED}:
            raise ValueError("Decision must be approved or rejected")
        return value


class GovernmentApplicationResponse(RegistrationApplicationResponse):
    owner_name: str
    owner_email: str
    property_type: str
    address: str
    area_sq_meters: float
    description: str | None
    documents: list[str] = Field(default_factory=list)


class AuditLogResponse(BaseModel):
    id: UUID
    action: str
    entity_type: str
    entity_id: UUID
    details: dict[str, str]
    created_at: datetime
