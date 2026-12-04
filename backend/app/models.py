import secrets
import uuid
from datetime import datetime
from enum import StrEnum
from typing import Any

from geoalchemy2 import Geometry
from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    LargeBinary,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import TypeDecorator

from app.db import Base


class PostGISPolygon(TypeDecorator[Any]):
    impl = LargeBinary
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(
                Geometry(geometry_type="POLYGON", srid=4326, spatial_index=False)
            )
        return dialect.type_descriptor(LargeBinary())


class UserRole(StrEnum):
    CITIZEN = "citizen"
    GOVERNMENT = "government"


class ApplicationStatus(StrEnum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    REJECTED = "rejected"


class PropertyDocumentType(StrEnum):
    SALE_DEED = "sale_deed"
    TITLE_DEED = "title_deed"
    ENCUMBRANCE_CERTIFICATE = "encumbrance_certificate"
    TAX_RECEIPT = "tax_receipt"
    SURVEY_MAP = "survey_map"
    IDENTITY_DOCUMENT = "identity_document"
    OTHER = "other"


class BlockchainTransactionType(StrEnum):
    REGISTRATION = "registration"
    OWNERSHIP_TRANSFER = "ownership_transfer"
    DOCUMENT_HASH_UPDATE = "document_hash_update"


class BlockchainTransactionStatus(StrEnum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    FAILED = "failed"


class OwnershipTransferStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    COMPLETED = "completed"
    FAILED = "failed"


class PurchaseInterestStatus(StrEnum):
    PENDING = "pending"


class TaxPaymentStatus(StrEnum):
    UNPAID = "unpaid"
    PAID = "paid"
    OVERDUE = "overdue"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole, native_enum=False), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    properties: Mapped[list["Property"]] = relationship(back_populates="owner")


class RevokedToken(Base):
    __tablename__ = "revoked_tokens"

    jti: Mapped[str] = mapped_column(String(36), primary_key=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    property_type: Mapped[str] = mapped_column(String(60))
    address: Mapped[str] = mapped_column(String(500))
    area_sq_meters: Mapped[float] = mapped_column(Numeric(12, 2))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    verification_token: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, default=lambda: secrets.token_urlsafe(32)
    )
    boundary: Mapped[Any | None] = mapped_column(PostGISPolygon(), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    owner: Mapped[User] = relationship(back_populates="properties")
    application: Mapped["RegistrationApplication"] = relationship(back_populates="property", uselist=False)
    documents: Mapped[list["PropertyDocument"]] = relationship(
        back_populates="property", cascade="all, delete-orphan"
    )
    blockchain_transactions: Mapped[list["BlockchainTransaction"]] = relationship(
        back_populates="property"
    )
    marketplace_listings: Mapped[list["MarketplaceListing"]] = relationship(
        back_populates="property"
    )


class RegistrationApplication(Base):
    __tablename__ = "registration_applications"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), unique=True, index=True)
    status: Mapped[ApplicationStatus] = mapped_column(
        Enum(ApplicationStatus, native_enum=False), default=ApplicationStatus.DRAFT, index=True
    )
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reviewed_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    decision_remark: Mapped[str | None] = mapped_column(Text, nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    property: Mapped[Property] = relationship(back_populates="application")


class PropertyDocument(Base):
    __tablename__ = "property_documents"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), index=True)
    uploaded_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    document_type: Mapped[PropertyDocumentType] = mapped_column(
        Enum(PropertyDocumentType, native_enum=False), index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255))
    mime_type: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int] = mapped_column()
    ipfs_cid: Mapped[str] = mapped_column(String(128), unique=True)
    encrypted_document_hash: Mapped[str] = mapped_column(String(64))
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    property: Mapped[Property] = relationship(back_populates="documents")


class MarketplaceListing(Base):
    __tablename__ = "marketplace_listings"
    __table_args__ = (
        Index(
            "uq_marketplace_listings_active_property",
            "property_id",
            unique=True,
            postgresql_where=text("is_active"),
            sqlite_where=text("is_active = 1"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), index=True)
    seller_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    asking_price: Mapped[float] = mapped_column(Numeric(14, 2))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    property: Mapped[Property] = relationship(back_populates="marketplace_listings")
    seller: Mapped[User] = relationship()


class PurchaseInterest(Base):
    __tablename__ = "purchase_interests"
    __table_args__ = (
        UniqueConstraint("listing_id", "buyer_id", name="uq_purchase_interests_listing_buyer"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    listing_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("marketplace_listings.id"), index=True)
    buyer_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[PurchaseInterestStatus] = mapped_column(
        Enum(PurchaseInterestStatus, native_enum=False),
        default=PurchaseInterestStatus.PENDING,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    listing: Mapped[MarketplaceListing] = relationship()
    buyer: Mapped[User] = relationship()


class OwnershipTransferRequest(Base):
    __tablename__ = "ownership_transfer_requests"
    __table_args__ = (
        Index(
            "uq_ownership_transfer_requests_active_property",
            "property_id",
            unique=True,
            postgresql_where=text("status IN ('PENDING', 'APPROVED', 'FAILED')"),
            sqlite_where=text("status IN ('PENDING', 'APPROVED', 'FAILED')"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), index=True)
    requester_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    target_owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    reviewed_by_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    status: Mapped[OwnershipTransferStatus] = mapped_column(
        Enum(OwnershipTransferStatus, native_enum=False),
        default=OwnershipTransferStatus.PENDING,
        index=True,
    )
    decision_remark: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    property: Mapped[Property] = relationship()
    requester: Mapped[User] = relationship(foreign_keys=[requester_id])
    target_owner: Mapped[User] = relationship(foreign_keys=[target_owner_id])
    reviewed_by: Mapped[User | None] = relationship(foreign_keys=[reviewed_by_id])
    blockchain_transactions: Mapped[list["BlockchainTransaction"]] = relationship(
        back_populates="transfer_request", order_by="BlockchainTransaction.created_at"
    )


class PropertyTax(Base):
    __tablename__ = "property_taxes"
    __table_args__ = (
        UniqueConstraint("property_id", "tax_year", name="uq_property_taxes_property_year"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), index=True)
    created_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    tax_year: Mapped[int] = mapped_column()
    amount: Mapped[float] = mapped_column(Numeric(14, 2))
    payment_status: Mapped[TaxPaymentStatus] = mapped_column(
        Enum(TaxPaymentStatus, native_enum=False),
        default=TaxPaymentStatus.UNPAID,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    property: Mapped[Property] = relationship()
    created_by: Mapped[User] = relationship()


class GovernmentNotice(Base):
    __tablename__ = "government_notices"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("properties.id"), index=True, nullable=True
    )
    created_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    property: Mapped[Property | None] = relationship()
    created_by: Mapped[User] = relationship()


class BlockchainTransaction(Base):
    __tablename__ = "blockchain_transactions"
    __table_args__ = (
        Index(
            "uq_blockchain_transactions_one_pending_per_property",
            "property_id",
            unique=True,
            postgresql_where=text("status = 'PENDING'"),
            sqlite_where=text("status = 'PENDING'"),
        ),
        Index(
            "uq_blockchain_transactions_one_confirmed_registration",
            "property_id",
            unique=True,
            postgresql_where=text("transaction_type = 'REGISTRATION' AND status = 'CONFIRMED'"),
            sqlite_where=text("transaction_type = 'REGISTRATION' AND status = 'CONFIRMED'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    property_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("properties.id"), index=True)
    application_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("registration_applications.id"), nullable=True, index=True
    )
    initiated_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    transaction_type: Mapped[BlockchainTransactionType] = mapped_column(
        Enum(BlockchainTransactionType, native_enum=False), index=True
    )
    status: Mapped[BlockchainTransactionStatus] = mapped_column(
        Enum(BlockchainTransactionStatus, native_enum=False), default=BlockchainTransactionStatus.PENDING, index=True
    )
    transaction_hash: Mapped[str | None] = mapped_column(String(66), unique=True, nullable=True)
    raw_transaction: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    block_number: Mapped[int | None] = mapped_column(nullable=True)
    signer_address: Mapped[str] = mapped_column(String(42))
    contract_address: Mapped[str] = mapped_column(String(42))
    document_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    previous_owner_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    target_owner_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    transfer_request_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("ownership_transfer_requests.id"), nullable=True, index=True
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    property: Mapped[Property] = relationship(back_populates="blockchain_transactions")
    application: Mapped[RegistrationApplication | None] = relationship()
    initiated_by: Mapped[User] = relationship(foreign_keys=[initiated_by_id])
    previous_owner: Mapped[User | None] = relationship(foreign_keys=[previous_owner_id])
    target_owner: Mapped[User | None] = relationship(foreign_keys=[target_owner_id])
    transfer_request: Mapped[OwnershipTransferRequest | None] = relationship(
        back_populates="blockchain_transactions"
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    actor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    action: Mapped[str] = mapped_column(String(100), index=True)
    entity_type: Mapped[str] = mapped_column(String(80))
    entity_id: Mapped[uuid.UUID] = mapped_column(index=True)
    details: Mapped[dict[str, str]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
