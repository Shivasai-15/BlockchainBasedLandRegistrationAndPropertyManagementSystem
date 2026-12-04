from io import BytesIO
from typing import Any
from uuid import UUID

import qrcode
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.engine import Row
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db import get_db
from app.models import (
    BlockchainTransaction,
    BlockchainTransactionType,
    Property,
    RegistrationApplication,
)
from app.schemas import PublicVerificationResponse

router = APIRouter(prefix="/verification", tags=["public verification"])


def property_verification_record(token: str, database: Session) -> Row[Any]:
    record = database.execute(
        select(
            Property.id,
            Property.title,
            Property.property_type,
            Property.area_sq_meters,
            RegistrationApplication.status,
        )
        .join(RegistrationApplication, RegistrationApplication.property_id == Property.id)
        .where(Property.verification_token == token)
    ).one_or_none()
    if record is None:
        raise HTTPException(status_code=404, detail="Verification record not found")
    return record


def registration_transaction(property_id: UUID, database: Session) -> Row[Any] | None:
    return database.execute(
        select(
            BlockchainTransaction.status,
            BlockchainTransaction.transaction_hash,
            BlockchainTransaction.block_number,
            BlockchainTransaction.confirmed_at,
        )
        .where(
            BlockchainTransaction.property_id == property_id,
            BlockchainTransaction.transaction_type == BlockchainTransactionType.REGISTRATION,
        )
        .order_by(BlockchainTransaction.created_at.desc())
        .limit(1)
    ).one_or_none()


@router.get("/{token}", response_model=PublicVerificationResponse)
def verify_property(
    token: str,
    response: Response,
    database: Session = Depends(get_db),
) -> PublicVerificationResponse:
    record = property_verification_record(token, database)
    transaction = registration_transaction(record.id, database)
    response.headers["Cache-Control"] = "no-store"
    return PublicVerificationResponse(
        property_title=record.title,
        property_type=record.property_type,
        area_sq_meters=float(record.area_sq_meters),
        registration_status=record.status,
        blockchain_status=transaction.status if transaction is not None else None,
        blockchain_transaction_hash=transaction.transaction_hash if transaction is not None else None,
        blockchain_block_number=transaction.block_number if transaction is not None else None,
        blockchain_confirmed_at=transaction.confirmed_at if transaction is not None else None,
    )


@router.get("/{token}/qr", response_class=Response)
def property_verification_qr(token: str, database: Session = Depends(get_db)) -> Response:
    property_id = database.scalar(select(Property.id).where(Property.verification_token == token))
    if property_id is None:
        raise HTTPException(status_code=404, detail="Verification record not found")
    verification_url = f"{settings.public_app_url.rstrip('/')}/verify/{token}"
    image = qrcode.make(verification_url)
    output = BytesIO()
    image.save(output, format="PNG")
    return Response(
        content=output.getvalue(),
        media_type="image/png",
        headers={"Cache-Control": "no-store"},
    )
