"""Add property boundaries and public verification tokens.

Revision ID: 0004_gis_and_verification
Revises: 0003_blockchain_transactions
"""

import secrets

import sqlalchemy as sa
from alembic import op
from geoalchemy2 import Geometry

revision = "0004_gis_and_verification"
down_revision = "0003_blockchain_transactions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.add_column("properties", sa.Column("verification_token", sa.String(length=64), nullable=True))
    op.add_column(
        "properties",
        sa.Column(
            "boundary",
            Geometry(geometry_type="POLYGON", srid=4326, spatial_index=False),
            nullable=True,
        ),
    )

    connection = op.get_bind()
    property_ids = connection.execute(sa.text("SELECT id FROM properties")).scalars().all()
    for property_id in property_ids:
        connection.execute(
            sa.text("UPDATE properties SET verification_token = :token WHERE id = :property_id"),
            {"token": secrets.token_urlsafe(32), "property_id": property_id},
        )

    op.alter_column("properties", "verification_token", nullable=False)
    op.create_index(
        "ix_properties_verification_token",
        "properties",
        ["verification_token"],
        unique=True,
    )
    op.create_index(
        "idx_properties_boundary_gist",
        "properties",
        ["boundary"],
        postgresql_using="gist",
    )


def downgrade() -> None:
    op.drop_index("idx_properties_boundary_gist", table_name="properties")
    op.drop_index("ix_properties_verification_token", table_name="properties")
    op.drop_column("properties", "boundary")
    op.drop_column("properties", "verification_token")
