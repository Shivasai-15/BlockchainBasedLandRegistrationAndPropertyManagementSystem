from datetime import datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models import (
    ApplicationStatus,
    BlockchainTransactionStatus,
    BlockchainTransactionType,
    OwnershipTransferStatus,
    PropertyDocumentType,
    PurchaseInterestStatus,
    TaxPaymentStatus,
    UserRole,
)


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


class PropertyDocumentResponse(BaseModel):
    id: UUID
    property_id: UUID
    document_type: PropertyDocumentType
    original_filename: str
    mime_type: str
    size_bytes: int
    ipfs_cid: str
    encrypted_document_hash: str
    uploaded_at: datetime


class PropertyResponse(PropertyCreate):
    id: UUID
    application_status: ApplicationStatus
    decision_remark: str | None
    created_at: datetime
    updated_at: datetime
    documents: list[PropertyDocumentResponse] = Field(default_factory=list)
    blockchain_status: BlockchainTransactionStatus | None = None
    blockchain_transaction_hash: str | None = None
    verification_token: str


class PropertyMapResponse(BaseModel):
    id: UUID
    title: str
    property_type: str
    address: str
    area_sq_meters: float
    application_status: ApplicationStatus
    boundary: dict[str, Any] | None
    owner_name: str | None = None


class BoundaryUpdate(BaseModel):
    type: Literal["Polygon"]
    coordinates: list[list[list[float]]]

    @field_validator("coordinates")
    @classmethod
    def validate_polygon_rings(cls, rings: list[list[list[float]]]) -> list[list[list[float]]]:
        if not rings:
            raise ValueError("A polygon must contain an outer boundary ring")
        for ring in rings:
            if len(ring) < 4:
                raise ValueError("Each polygon ring must contain at least four positions")
            if ring[0] != ring[-1]:
                raise ValueError("Each polygon ring must be closed")
            for position in ring:
                if len(position) != 2:
                    raise ValueError("Polygon positions must contain longitude and latitude")
                longitude, latitude = position
                if not -180 <= longitude <= 180 or not -90 <= latitude <= 90:
                    raise ValueError("Polygon coordinates must be valid longitude and latitude")
        return rings


class PublicVerificationResponse(BaseModel):
    property_title: str
    property_type: str
    area_sq_meters: float
    registration_status: ApplicationStatus
    blockchain_status: BlockchainTransactionStatus | None
    blockchain_transaction_hash: str | None
    blockchain_block_number: int | None
    blockchain_confirmed_at: datetime | None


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
    documents: list[PropertyDocumentResponse] = Field(default_factory=list)


class BlockchainTransactionResponse(BaseModel):
    id: UUID
    property_id: UUID
    property_title: str
    application_id: UUID | None
    transaction_type: BlockchainTransactionType
    status: BlockchainTransactionStatus
    transaction_hash: str | None
    block_number: int | None
    signer_address: str
    contract_address: str
    document_hash: str | None
    previous_owner_name: str | None
    target_owner_name: str | None
    error_message: str | None
    created_at: datetime
    confirmed_at: datetime | None


class BlockchainRegisteredPropertyOption(BaseModel):
    id: UUID
    title: str
    current_owner_name: str


class MarketplaceListingCreate(BaseModel):
    property_id: UUID
    asking_price: Decimal = Field(gt=0, max_digits=14, decimal_places=2)


class MarketplaceListingResponse(BaseModel):
    id: UUID
    property_id: UUID
    property_title: str
    property_type: str
    address: str
    area_sq_meters: float
    description: str | None
    asking_price: float
    created_at: datetime


class PurchaseInterestCreate(BaseModel):
    message: str | None = Field(default=None, max_length=1_000)

    @field_validator("message")
    @classmethod
    def clean_message(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class PurchaseInterestResponse(BaseModel):
    id: UUID
    listing_id: UUID
    property_title: str
    buyer_name: str
    buyer_email: str
    message: str | None
    status: PurchaseInterestStatus
    created_at: datetime


class OwnershipTransferRequestCreate(BaseModel):
    property_id: UUID
    target_owner_email: str = Field(min_length=5, max_length=320)

    @field_validator("target_owner_email")
    @classmethod
    def normalize_target_email(cls, value: str) -> str:
        email = value.strip().lower()
        if "@" not in email or email.startswith("@") or email.endswith("@"):
            raise ValueError("Enter a valid citizen email address")
        return email


class OwnershipTransferDecision(BaseModel):
    decision: Literal["approved", "rejected"]
    remark: str = Field(min_length=3, max_length=2_000)

    @field_validator("remark")
    @classmethod
    def clean_remark(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Enter a review remark of at least three characters")
        return cleaned


class OwnershipTransferRequestResponse(BaseModel):
    id: UUID
    property_id: UUID
    property_title: str
    property_type: str
    address: str
    requester_name: str
    target_owner_name: str
    target_owner_email: str
    status: OwnershipTransferStatus
    decision_remark: str | None
    blockchain_transaction_status: BlockchainTransactionStatus | None
    blockchain_transaction_hash: str | None
    blockchain_error: str | None
    created_at: datetime
    reviewed_at: datetime | None
    completed_at: datetime | None


class PropertyTaxCreate(BaseModel):
    property_id: UUID
    tax_year: int = Field(ge=2000, le=2100)
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    payment_status: TaxPaymentStatus = TaxPaymentStatus.UNPAID


class PropertyTaxPaymentUpdate(BaseModel):
    payment_status: TaxPaymentStatus


class PropertyTaxResponse(BaseModel):
    id: UUID
    property_id: UUID
    property_title: str
    tax_year: int
    amount: float
    payment_status: TaxPaymentStatus
    created_at: datetime


class GovernmentNoticeCreate(BaseModel):
    property_id: UUID | None = None
    title: str = Field(min_length=3, max_length=160)
    body: str = Field(min_length=10, max_length=5_000)

    @field_validator("title", "body")
    @classmethod
    def strip_notice_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Notice text cannot be blank")
        return cleaned


class GovernmentNoticeResponse(BaseModel):
    id: UUID
    property_id: UUID | None
    property_title: str | None
    title: str
    body: str
    created_at: datetime


class BlockchainVerificationResponse(BaseModel):
    property_id: UUID
    registered: bool
    document_hash: str | None
    integrity_verified: bool


class BlockchainHistoryResponse(BaseModel):
    property_id: UUID
    owner_references: list[str]


class AuditLogResponse(BaseModel):
    id: UUID
    action: str
    entity_type: str
    entity_id: UUID
    details: dict[str, str]
    created_at: datetime
