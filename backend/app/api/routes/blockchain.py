from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload
from web3 import Web3

from app.api.dependencies import get_current_user, require_role
from app.api.routes.government import application_response
from app.core.config import settings
from app.db import get_db
from app.models import (
    ApplicationStatus,
    BlockchainTransaction,
    BlockchainTransactionStatus,
    BlockchainTransactionType,
    Property,
    RegistrationApplication,
    User,
    UserRole,
)
from app.schemas import (
    BlockchainHistoryResponse,
    BlockchainRegisteredPropertyOption,
    BlockchainTransactionResponse,
    BlockchainVerificationResponse,
    GovernmentApplicationResponse,
)
from app.services import blockchain as blockchain_service
from app.services import blockchain_transactions as transaction_service

router = APIRouter(tags=["blockchain"])


def transaction_response(transaction: BlockchainTransaction) -> BlockchainTransactionResponse:
    return BlockchainTransactionResponse(
        id=transaction.id,
        property_id=transaction.property_id,
        property_title=transaction.property.title,
        application_id=transaction.application_id,
        transaction_type=transaction.transaction_type,
        status=transaction.status,
        transaction_hash=transaction.transaction_hash,
        block_number=transaction.block_number,
        signer_address=transaction.signer_address,
        contract_address=transaction.contract_address,
        document_hash=transaction.document_hash,
        previous_owner_name=(
            transaction.previous_owner.full_name if transaction.previous_owner is not None else None
        ),
        target_owner_name=(
            transaction.target_owner.full_name if transaction.target_owner is not None else None
        ),
        error_message=transaction.error_message,
        created_at=transaction.created_at,
        confirmed_at=transaction.confirmed_at,
    )


def configured_client() -> blockchain_service.BlockchainClient:
    try:
        return blockchain_service.BlockchainClient()
    except blockchain_service.BlockchainError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


def property_document_commitment(property_record: Property) -> tuple[bytes, str]:
    try:
        commitment = blockchain_service.document_manifest_hash(
            [document.encrypted_document_hash for document in property_record.documents]
        )
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return commitment, Web3.to_hex(commitment)[2:]


def property_or_404(property_id: UUID, database: Session) -> Property:
    property_record = database.scalar(
        select(Property)
        .options(joinedload(Property.owner), selectinload(Property.documents))
        .where(Property.id == property_id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    return property_record


@router.get(
    "/government/blockchain/eligible-applications",
    response_model=list[GovernmentApplicationResponse],
)
def list_eligible_applications(
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[GovernmentApplicationResponse]:
    del official
    confirmed_registration = select(BlockchainTransaction.id).where(
        BlockchainTransaction.property_id == RegistrationApplication.property_id,
        BlockchainTransaction.transaction_type == BlockchainTransactionType.REGISTRATION,
        BlockchainTransaction.status == BlockchainTransactionStatus.CONFIRMED,
    )
    applications = database.scalars(
        select(RegistrationApplication)
        .options(
            joinedload(RegistrationApplication.property).joinedload(Property.owner),
            joinedload(RegistrationApplication.property).selectinload(Property.documents),
        )
        .where(
            RegistrationApplication.status == ApplicationStatus.APPROVED,
            RegistrationApplication.property.has(Property.documents.any()),
            ~confirmed_registration.exists(),
        )
        .order_by(RegistrationApplication.decided_at.asc())
    ).unique().all()
    return [application_response(application) for application in applications]


@router.get(
    "/government/blockchain/transactions",
    response_model=list[BlockchainTransactionResponse],
)
def list_blockchain_transactions(
    limit: int = Query(default=50, ge=1, le=200),
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[BlockchainTransactionResponse]:
    del official
    transactions = database.scalars(
        select(BlockchainTransaction)
        .options(
            joinedload(BlockchainTransaction.property),
            joinedload(BlockchainTransaction.previous_owner),
            joinedload(BlockchainTransaction.target_owner),
        )
        .order_by(BlockchainTransaction.created_at.desc())
        .limit(limit)
    ).all()
    return [transaction_response(transaction) for transaction in transactions]


@router.get(
    "/government/blockchain/registered-properties",
    response_model=list[BlockchainRegisteredPropertyOption],
)
def list_registered_properties(
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[BlockchainRegisteredPropertyOption]:
    del official
    registered_property_ids = select(BlockchainTransaction.property_id).where(
        BlockchainTransaction.transaction_type == BlockchainTransactionType.REGISTRATION,
        BlockchainTransaction.status == BlockchainTransactionStatus.CONFIRMED,
    )
    properties = database.scalars(
        select(Property)
        .options(joinedload(Property.owner))
        .where(Property.id.in_(registered_property_ids))
        .order_by(Property.title.asc())
    ).all()
    return [
        BlockchainRegisteredPropertyOption(
            id=property_record.id,
            title=property_record.title,
            current_owner_name=property_record.owner.full_name,
        )
        for property_record in properties
    ]


@router.post(
    "/government/blockchain/applications/{application_id}/register",
    response_model=BlockchainTransactionResponse,
)
def register_approved_application(
    application_id: UUID,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> BlockchainTransactionResponse:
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
    if application.status != ApplicationStatus.APPROVED:
        raise HTTPException(
            status_code=409,
            detail="Only officially approved applications can be registered on the blockchain",
        )
    property_record = application.property
    if not property_record.documents:
        raise HTTPException(
            status_code=409, detail="Upload at least one supporting document before registration"
        )
    existing = transaction_service.confirmed_registration(database, property_record.id)
    if existing is not None:
        return transaction_response(existing)

    client = configured_client()
    document_hash, document_hash_hex = property_document_commitment(property_record)
    transaction = transaction_service.reserve_transaction(
        database,
        property_record=property_record,
        initiated_by=official,
        transaction_type=BlockchainTransactionType.REGISTRATION,
        application_id=application.id,
        document_hash=document_hash_hex,
        signer_address=client.signer_address,
        contract_address=client.contract_address,
    )
    try:
        function = client.register_property(
            blockchain_service.opaque_reference("property", str(property_record.id)),
            blockchain_service.opaque_reference("owner", str(property_record.owner_id)),
            document_hash,
        )
    except blockchain_service.BlockchainError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    transaction = transaction_service.execute_transaction(
        database,
        transaction,
        client,
        function,
        settings.blockchain_receipt_timeout_seconds,
    )
    return transaction_response(transaction)


@router.post(
    "/government/blockchain/properties/{property_id}/document-hash",
    response_model=BlockchainTransactionResponse,
)
def update_property_document_hash(
    property_id: UUID,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> BlockchainTransactionResponse:
    property_record = property_or_404(property_id, database)
    registration = transaction_service.confirmed_registration(database, property_record.id)
    if registration is None:
        raise HTTPException(status_code=409, detail="Property is not registered on the blockchain")
    document_hash, document_hash_hex = property_document_commitment(property_record)
    client = configured_client()
    registered, _, on_chain_hash = client.verify_property(
        blockchain_service.opaque_reference("property", str(property_record.id))
    )
    if not registered:
        raise HTTPException(status_code=409, detail="Property is not registered on the blockchain")
    if on_chain_hash == document_hash:
        return transaction_response(registration)

    transaction = transaction_service.reserve_transaction(
        database,
        property_record=property_record,
        initiated_by=official,
        transaction_type=BlockchainTransactionType.DOCUMENT_HASH_UPDATE,
        document_hash=document_hash_hex,
        signer_address=client.signer_address,
        contract_address=client.contract_address,
    )
    function = client.update_document_hash(
        blockchain_service.opaque_reference("property", str(property_record.id)),
        document_hash,
    )
    transaction = transaction_service.execute_transaction(
        database,
        transaction,
        client,
        function,
        settings.blockchain_receipt_timeout_seconds,
    )
    return transaction_response(transaction)


@router.get(
    "/properties/{property_id}/blockchain-verification",
    response_model=BlockchainVerificationResponse,
)
def verify_property_on_chain(
    property_id: UUID,
    actor: User = Depends(get_current_user),
    database: Session = Depends(get_db),
) -> BlockchainVerificationResponse:
    property_record = property_or_404(property_id, database)
    if actor.role == UserRole.CITIZEN and property_record.owner_id != actor.id:
        raise HTTPException(status_code=404, detail="Property not found")
    client = configured_client()
    registered, _, on_chain_hash = client.verify_property(
        blockchain_service.opaque_reference("property", str(property_record.id))
    )
    expected_hash = None
    if property_record.documents:
        _, expected_hash = property_document_commitment(property_record)
    return BlockchainVerificationResponse(
        property_id=property_record.id,
        registered=registered,
        document_hash=Web3.to_hex(on_chain_hash)[2:] if registered else None,
        integrity_verified=(
            registered
            and expected_hash is not None
            and Web3.to_hex(on_chain_hash)[2:] == expected_hash
        ),
    )


@router.get(
    "/government/blockchain/properties/{property_id}/history",
    response_model=BlockchainHistoryResponse,
)
def property_blockchain_history(
    property_id: UUID,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> BlockchainHistoryResponse:
    del official
    property_record = property_or_404(property_id, database)
    client = configured_client()
    references = client.property_history(
        blockchain_service.opaque_reference("property", str(property_record.id))
    )
    return BlockchainHistoryResponse(
        property_id=property_record.id,
        owner_references=[Web3.to_hex(reference) for reference in references],
    )
