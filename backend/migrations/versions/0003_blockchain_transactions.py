"""Persist blockchain transaction attempts and confirmations.

Revision ID: 0003_blockchain_transactions
Revises: 0002_property_documents
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0003_blockchain_transactions"
down_revision = "0002_property_documents"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "blockchain_transactions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("property_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("application_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("initiated_by_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("transaction_type", sa.String(length=20), nullable=False),
        sa.Column("status", sa.String(length=9), nullable=False),
        sa.Column("transaction_hash", sa.String(length=66), nullable=True),
        sa.Column("raw_transaction", sa.LargeBinary(), nullable=True),
        sa.Column("block_number", sa.Integer(), nullable=True),
        sa.Column("signer_address", sa.String(length=42), nullable=False),
        sa.Column("contract_address", sa.String(length=42), nullable=False),
        sa.Column("document_hash", sa.String(length=64), nullable=True),
        sa.Column("previous_owner_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("target_owner_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["property_id"], ["properties.id"]),
        sa.ForeignKeyConstraint(["application_id"], ["registration_applications.id"]),
        sa.ForeignKeyConstraint(["initiated_by_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["previous_owner_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["target_owner_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("transaction_hash", name="blockchain_transactions_transaction_hash_key"),
    )
    op.create_index("ix_blockchain_transactions_property_id", "blockchain_transactions", ["property_id"])
    op.create_index(
        "ix_blockchain_transactions_application_id", "blockchain_transactions", ["application_id"]
    )
    op.create_index(
        "ix_blockchain_transactions_initiated_by_id", "blockchain_transactions", ["initiated_by_id"]
    )
    op.create_index(
        "ix_blockchain_transactions_transaction_type",
        "blockchain_transactions",
        ["transaction_type"],
    )
    op.create_index("ix_blockchain_transactions_status", "blockchain_transactions", ["status"])
    op.create_index(
        "uq_blockchain_transactions_one_pending_per_property",
        "blockchain_transactions",
        ["property_id"],
        unique=True,
        postgresql_where=sa.text("status = 'PENDING'"),
    )
    op.create_index(
        "uq_blockchain_transactions_one_confirmed_registration",
        "blockchain_transactions",
        ["property_id"],
        unique=True,
        postgresql_where=sa.text("transaction_type = 'REGISTRATION' AND status = 'CONFIRMED'"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_blockchain_transactions_one_confirmed_registration",
        table_name="blockchain_transactions",
    )
    op.drop_index(
        "uq_blockchain_transactions_one_pending_per_property",
        table_name="blockchain_transactions",
    )
    op.drop_index("ix_blockchain_transactions_status", table_name="blockchain_transactions")
    op.drop_index(
        "ix_blockchain_transactions_transaction_type", table_name="blockchain_transactions"
    )
    op.drop_index(
        "ix_blockchain_transactions_initiated_by_id", table_name="blockchain_transactions"
    )
    op.drop_index(
        "ix_blockchain_transactions_application_id", table_name="blockchain_transactions"
    )
    op.drop_index("ix_blockchain_transactions_property_id", table_name="blockchain_transactions")
    op.drop_table("blockchain_transactions")
