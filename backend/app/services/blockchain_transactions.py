from datetime import UTC, datetime
from threading import RLock
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from web3.contract.contract import ContractFunction

from app.models import (
    AuditLog,
    BlockchainTransaction,
    BlockchainTransactionStatus,
    BlockchainTransactionType,
    OwnershipTransferStatus,
    Property,
    User,
)
from app.services.blockchain import (
    BlockchainClient,
    BlockchainError,
    SignedTransaction,
)


class BlockchainOperationConflict(RuntimeError):
    pass


_SIGNER_TRANSACTION_LOCK = RLock()


def confirmed_registration(database: Session, property_id: UUID) -> BlockchainTransaction | None:
    return database.scalar(
        select(BlockchainTransaction)
        .options(
            joinedload(BlockchainTransaction.property),
            joinedload(BlockchainTransaction.previous_owner),
            joinedload(BlockchainTransaction.target_owner),
        )
        .where(
            BlockchainTransaction.property_id == property_id,
            BlockchainTransaction.transaction_type == BlockchainTransactionType.REGISTRATION,
            BlockchainTransaction.status == BlockchainTransactionStatus.CONFIRMED,
        )
    )


def reserve_transaction(
    database: Session,
    *,
    property_record: Property,
    initiated_by: User,
    transaction_type: BlockchainTransactionType,
    application_id: UUID | None = None,
    document_hash: str | None = None,
    previous_owner_id: UUID | None = None,
    target_owner_id: UUID | None = None,
    transfer_request_id: UUID | None = None,
    signer_address: str,
    contract_address: str,
) -> BlockchainTransaction:
    pending = database.scalar(
        select(BlockchainTransaction)
        .options(
            joinedload(BlockchainTransaction.property),
            joinedload(BlockchainTransaction.previous_owner),
            joinedload(BlockchainTransaction.target_owner),
        )
        .where(
            BlockchainTransaction.property_id == property_record.id,
            BlockchainTransaction.status == BlockchainTransactionStatus.PENDING,
        )
        .with_for_update()
    )
    if pending is not None:
        if (
            pending.transaction_type == transaction_type
            and pending.application_id == application_id
            and pending.document_hash == document_hash
            and pending.target_owner_id == target_owner_id
            and pending.transfer_request_id == transfer_request_id
        ):
            return pending
        raise BlockchainOperationConflict(
            "Another blockchain transaction is pending for this property"
        )

    transaction = BlockchainTransaction(
        property=property_record,
        application_id=application_id,
        initiated_by_id=initiated_by.id,
        transaction_type=transaction_type,
        status=BlockchainTransactionStatus.PENDING,
        signer_address=signer_address,
        contract_address=contract_address,
        document_hash=document_hash,
        previous_owner_id=previous_owner_id,
        target_owner_id=target_owner_id,
        transfer_request_id=transfer_request_id,
    )
    database.add(transaction)
    try:
        database.flush()
        database.add(
            AuditLog(
                actor_id=initiated_by.id,
                action="blockchain_transaction_started",
                entity_type="blockchain_transaction",
                entity_id=transaction.id,
                details={
                    "property_id": str(property_record.id),
                    "transaction_type": transaction_type.value,
                },
            )
        )
        database.commit()
    except IntegrityError as error:
        database.rollback()
        pending = database.scalar(
            select(BlockchainTransaction)
            .options(
                joinedload(BlockchainTransaction.property),
                joinedload(BlockchainTransaction.previous_owner),
                joinedload(BlockchainTransaction.target_owner),
            )
            .where(
                BlockchainTransaction.property_id == property_record.id,
                BlockchainTransaction.status == BlockchainTransactionStatus.PENDING,
            )
        )
        if (
            pending is not None
            and pending.transaction_type == transaction_type
            and pending.application_id == application_id
            and pending.document_hash == document_hash
            and pending.target_owner_id == target_owner_id
            and pending.transfer_request_id == transfer_request_id
        ):
            return pending
        raise BlockchainOperationConflict(
            "A blockchain transaction is already active for this property"
        ) from error
    database.refresh(transaction)
    return transaction


def execute_transaction(
    database: Session,
    transaction: BlockchainTransaction,
    client: BlockchainClient,
    function: ContractFunction,
    receipt_timeout_seconds: float,
) -> BlockchainTransaction:
    with _SIGNER_TRANSACTION_LOCK:
        return _execute_transaction(
            database, transaction, client, function, receipt_timeout_seconds
        )


def _execute_transaction(
    database: Session,
    transaction: BlockchainTransaction,
    client: BlockchainClient,
    function: ContractFunction,
    receipt_timeout_seconds: float,
) -> BlockchainTransaction:
    if transaction.transaction_hash and transaction.raw_transaction:
        signed_transaction = SignedTransaction(
            transaction_hash=transaction.transaction_hash,
            raw_transaction=transaction.raw_transaction,
        )
    else:
        try:
            signed_transaction = client.prepare_transaction(function)
        except BlockchainError as error:
            _fail_transaction(database, transaction, str(error))
            return transaction
        transaction.transaction_hash = signed_transaction.transaction_hash
        transaction.raw_transaction = signed_transaction.raw_transaction
        database.commit()

    try:
        client.broadcast_transaction(signed_transaction)
        receipt = client.wait_for_receipt(
            signed_transaction.transaction_hash, receipt_timeout_seconds
        )
    except BlockchainError as error:
        transaction.error_message = str(error)
        database.commit()
        database.refresh(transaction)
        return transaction

    if receipt is None:
        transaction.error_message = "Transaction is pending confirmation"
        database.commit()
        database.refresh(transaction)
        return transaction

    transaction.block_number = receipt.block_number
    transaction.raw_transaction = None
    if not receipt.successful:
        _fail_transaction(database, transaction, "Blockchain transaction reverted")
        return transaction

    transaction.status = BlockchainTransactionStatus.CONFIRMED
    transaction.error_message = None
    transaction.confirmed_at = datetime.now(UTC)
    if (
        transaction.transaction_type == BlockchainTransactionType.OWNERSHIP_TRANSFER
        and transaction.target_owner_id is not None
        and transaction.transfer_request is not None
        and transaction.transfer_request.status == OwnershipTransferStatus.APPROVED
    ):
        transaction.property.owner_id = transaction.target_owner_id
        transaction.transfer_request.status = OwnershipTransferStatus.COMPLETED
        transaction.transfer_request.completed_at = datetime.now(UTC)
        for listing in transaction.transfer_request.property.marketplace_listings:
            listing.is_active = False
    database.add(
        AuditLog(
            actor_id=transaction.initiated_by_id,
            action="blockchain_transaction_confirmed",
            entity_type="blockchain_transaction",
            entity_id=transaction.id,
            details={
                "property_id": str(transaction.property_id),
                "transaction_hash": transaction.transaction_hash or "",
            },
        )
    )
    database.commit()
    database.refresh(transaction)
    return transaction


def _fail_transaction(database: Session, transaction: BlockchainTransaction, reason: str) -> None:
    transaction.status = BlockchainTransactionStatus.FAILED
    transaction.error_message = reason
    transaction.raw_transaction = None
    if transaction.transfer_request is not None:
        transaction.transfer_request.status = OwnershipTransferStatus.FAILED
    database.add(
        AuditLog(
            actor_id=transaction.initiated_by_id,
            action="blockchain_transaction_failed",
            entity_type="blockchain_transaction",
            entity_id=transaction.id,
            details={
                "property_id": str(transaction.property_id),
                "transaction_hash": transaction.transaction_hash or "",
            },
        )
    )
    database.commit()
    database.refresh(transaction)
