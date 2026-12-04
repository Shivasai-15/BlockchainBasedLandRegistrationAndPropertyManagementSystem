"""Add marketplace, approved transfers, taxes, and notices.

Revision ID: 0005_phase7_features
Revises: 0004_gis_and_verification
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0005_phase7_features"
down_revision = "0004_gis_and_verification"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "ownership_transfer_requests",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("property_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("requester_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("target_owner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("reviewed_by_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("status", sa.String(length=9), nullable=False),
        sa.Column("decision_remark", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["property_id"], ["properties.id"]),
        sa.ForeignKeyConstraint(["requester_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["target_owner_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["reviewed_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_ownership_transfer_requests_property_id",
        "ownership_transfer_requests",
        ["property_id"],
    )
    op.create_index(
        "ix_ownership_transfer_requests_requester_id",
        "ownership_transfer_requests",
        ["requester_id"],
    )
    op.create_index(
        "ix_ownership_transfer_requests_target_owner_id",
        "ownership_transfer_requests",
        ["target_owner_id"],
    )
    op.create_index(
        "ix_ownership_transfer_requests_status", "ownership_transfer_requests", ["status"]
    )
    op.create_index(
        "uq_ownership_transfer_requests_active_property",
        "ownership_transfer_requests",
        ["property_id"],
        unique=True,
        postgresql_where=sa.text("status IN ('PENDING', 'APPROVED', 'FAILED')"),
    )

    op.add_column(
        "blockchain_transactions",
        sa.Column("transfer_request_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_blockchain_transactions_transfer_request_id",
        "blockchain_transactions",
        "ownership_transfer_requests",
        ["transfer_request_id"],
        ["id"],
    )
    op.create_index(
        "ix_blockchain_transactions_transfer_request_id",
        "blockchain_transactions",
        ["transfer_request_id"],
    )

    op.create_table(
        "marketplace_listings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("property_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("seller_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("asking_price", sa.Numeric(14, 2), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["property_id"], ["properties.id"]),
        sa.ForeignKeyConstraint(["seller_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_marketplace_listings_property_id", "marketplace_listings", ["property_id"])
    op.create_index("ix_marketplace_listings_seller_id", "marketplace_listings", ["seller_id"])
    op.create_index("ix_marketplace_listings_is_active", "marketplace_listings", ["is_active"])
    op.create_index(
        "uq_marketplace_listings_active_property",
        "marketplace_listings",
        ["property_id"],
        unique=True,
        postgresql_where=sa.text("is_active"),
    )

    op.create_table(
        "purchase_interests",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("listing_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("buyer_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=7), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["marketplace_listings.id"]),
        sa.ForeignKeyConstraint(["buyer_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("listing_id", "buyer_id", name="uq_purchase_interests_listing_buyer"),
    )
    op.create_index("ix_purchase_interests_listing_id", "purchase_interests", ["listing_id"])
    op.create_index("ix_purchase_interests_buyer_id", "purchase_interests", ["buyer_id"])
    op.create_index("ix_purchase_interests_status", "purchase_interests", ["status"])

    op.create_table(
        "property_taxes",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("property_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_by_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("tax_year", sa.Integer(), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("payment_status", sa.String(length=7), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["property_id"], ["properties.id"]),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("property_id", "tax_year", name="uq_property_taxes_property_year"),
    )
    op.create_index("ix_property_taxes_property_id", "property_taxes", ["property_id"])
    op.create_index("ix_property_taxes_created_by_id", "property_taxes", ["created_by_id"])
    op.create_index("ix_property_taxes_payment_status", "property_taxes", ["payment_status"])

    op.create_table(
        "government_notices",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("property_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("created_by_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["property_id"], ["properties.id"]),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_government_notices_property_id", "government_notices", ["property_id"])
    op.create_index("ix_government_notices_created_by_id", "government_notices", ["created_by_id"])


def downgrade() -> None:
    op.drop_index("ix_government_notices_created_by_id", table_name="government_notices")
    op.drop_index("ix_government_notices_property_id", table_name="government_notices")
    op.drop_table("government_notices")

    op.drop_index("ix_property_taxes_payment_status", table_name="property_taxes")
    op.drop_index("ix_property_taxes_created_by_id", table_name="property_taxes")
    op.drop_index("ix_property_taxes_property_id", table_name="property_taxes")
    op.drop_table("property_taxes")

    op.drop_index("ix_purchase_interests_status", table_name="purchase_interests")
    op.drop_index("ix_purchase_interests_buyer_id", table_name="purchase_interests")
    op.drop_index("ix_purchase_interests_listing_id", table_name="purchase_interests")
    op.drop_table("purchase_interests")

    op.drop_index("uq_marketplace_listings_active_property", table_name="marketplace_listings")
    op.drop_index("ix_marketplace_listings_is_active", table_name="marketplace_listings")
    op.drop_index("ix_marketplace_listings_seller_id", table_name="marketplace_listings")
    op.drop_index("ix_marketplace_listings_property_id", table_name="marketplace_listings")
    op.drop_table("marketplace_listings")

    op.drop_index(
        "ix_blockchain_transactions_transfer_request_id", table_name="blockchain_transactions"
    )
    op.drop_constraint(
        "fk_blockchain_transactions_transfer_request_id",
        "blockchain_transactions",
        type_="foreignkey",
    )
    op.drop_column("blockchain_transactions", "transfer_request_id")

    op.drop_index(
        "uq_ownership_transfer_requests_active_property",
        table_name="ownership_transfer_requests",
    )
    op.drop_index("ix_ownership_transfer_requests_status", table_name="ownership_transfer_requests")
    op.drop_index(
        "ix_ownership_transfer_requests_target_owner_id",
        table_name="ownership_transfer_requests",
    )
    op.drop_index(
        "ix_ownership_transfer_requests_requester_id",
        table_name="ownership_transfer_requests",
    )
    op.drop_index(
        "ix_ownership_transfer_requests_property_id",
        table_name="ownership_transfer_requests",
    )
    op.drop_table("ownership_transfer_requests")
