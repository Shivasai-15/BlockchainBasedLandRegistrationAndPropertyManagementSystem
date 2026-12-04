from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.api.dependencies import require_role
from app.core.config import settings
from app.db import get_db
from app.models import (
    ApplicationStatus,
    AuditLog,
    BlockchainTransaction,
    BlockchainTransactionStatus,
    BlockchainTransactionType,
    GovernmentNotice,
    MarketplaceListing,
    OwnershipTransferRequest,
    OwnershipTransferStatus,
    Property,
    PropertyTax,
    PurchaseInterest,
    User,
    UserRole,
)
from app.schemas import (
    GovernmentNoticeCreate,
    GovernmentNoticeResponse,
    MarketplaceListingCreate,
    MarketplaceListingResponse,
    OwnershipTransferDecision,
    OwnershipTransferRequestCreate,
    OwnershipTransferRequestResponse,
    PropertyTaxCreate,
    PropertyTaxPaymentUpdate,
    PropertyTaxResponse,
    PurchaseInterestCreate,
    PurchaseInterestResponse,
)
from app.services import blockchain as blockchain_service
from app.services import blockchain_transactions as transaction_service

router = APIRouter(tags=["marketplace and civic services"])


def marketplace_listing_response(listing: MarketplaceListing) -> MarketplaceListingResponse:
    property_record = listing.property
    return MarketplaceListingResponse(
        id=listing.id,
        property_id=property_record.id,
        property_title=property_record.title,
        property_type=property_record.property_type,
        address=property_record.address,
        area_sq_meters=float(property_record.area_sq_meters),
        description=property_record.description,
        asking_price=float(listing.asking_price),
        created_at=listing.created_at,
    )


def transfer_request_response(
    transfer_request: OwnershipTransferRequest,
) -> OwnershipTransferRequestResponse:
    property_record = transfer_request.property
    transaction = (
        transfer_request.blockchain_transactions[-1]
        if transfer_request.blockchain_transactions
        else None
    )
    return OwnershipTransferRequestResponse(
        id=transfer_request.id,
        property_id=property_record.id,
        property_title=property_record.title,
        property_type=property_record.property_type,
        address=property_record.address,
        requester_name=transfer_request.requester.full_name,
        target_owner_name=transfer_request.target_owner.full_name,
        target_owner_email=transfer_request.target_owner.email,
        status=transfer_request.status,
        decision_remark=transfer_request.decision_remark,
        blockchain_transaction_status=transaction.status if transaction is not None else None,
        blockchain_transaction_hash=transaction.transaction_hash if transaction is not None else None,
        blockchain_error=transaction.error_message if transaction is not None else None,
        created_at=transfer_request.created_at,
        reviewed_at=transfer_request.reviewed_at,
        completed_at=transfer_request.completed_at,
    )


def transfer_request_options():
    return (
        joinedload(OwnershipTransferRequest.property),
        joinedload(OwnershipTransferRequest.requester),
        joinedload(OwnershipTransferRequest.target_owner),
        selectinload(OwnershipTransferRequest.blockchain_transactions),
    )


def tax_response(tax: PropertyTax) -> PropertyTaxResponse:
    return PropertyTaxResponse(
        id=tax.id,
        property_id=tax.property_id,
        property_title=tax.property.title,
        tax_year=tax.tax_year,
        amount=float(tax.amount),
        payment_status=tax.payment_status,
        created_at=tax.created_at,
    )


def notice_response(notice: GovernmentNotice) -> GovernmentNoticeResponse:
    return GovernmentNoticeResponse(
        id=notice.id,
        property_id=notice.property_id,
        property_title=notice.property.title if notice.property is not None else None,
        title=notice.title,
        body=notice.body,
        created_at=notice.created_at,
    )


@router.get("/marketplace/listings", response_model=list[MarketplaceListingResponse])
def browse_marketplace(
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[MarketplaceListingResponse]:
    del citizen
    listings = database.scalars(
        select(MarketplaceListing)
        .options(joinedload(MarketplaceListing.property))
        .where(MarketplaceListing.is_active)
        .order_by(MarketplaceListing.created_at.desc())
    ).unique().all()
    return [marketplace_listing_response(listing) for listing in listings]


@router.post(
    "/marketplace/listings",
    response_model=MarketplaceListingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_marketplace_listing(
    payload: MarketplaceListingCreate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> MarketplaceListingResponse:
    property_record = database.scalar(
        select(Property)
        .options(joinedload(Property.application))
        .where(Property.id == payload.property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Owned property not found")
    if property_record.application.status != ApplicationStatus.APPROVED:
        raise HTTPException(
            status_code=409, detail="Only officially approved properties can be listed"
        )
    listing = MarketplaceListing(
        property_id=property_record.id,
        seller_id=citizen.id,
        asking_price=payload.asking_price,
    )
    database.add(listing)
    try:
        database.commit()
    except IntegrityError as error:
        database.rollback()
        raise HTTPException(
            status_code=409, detail="This property already has an active marketplace listing"
        ) from error
    database.refresh(listing)
    listing.property = property_record
    return marketplace_listing_response(listing)


@router.delete("/marketplace/listings/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def close_marketplace_listing(
    listing_id: UUID,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> Response:
    listing = database.scalar(
        select(MarketplaceListing).where(
            MarketplaceListing.id == listing_id,
            MarketplaceListing.seller_id == citizen.id,
            MarketplaceListing.is_active,
        )
    )
    if listing is None:
        raise HTTPException(status_code=404, detail="Active listing not found")
    listing.is_active = False
    database.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/marketplace/listings/my/interests", response_model=list[PurchaseInterestResponse])
def list_my_purchase_interests(
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[PurchaseInterestResponse]:
    interests = database.scalars(
        select(PurchaseInterest)
        .options(
            joinedload(PurchaseInterest.buyer),
            joinedload(PurchaseInterest.listing).joinedload(MarketplaceListing.property),
        )
        .where(PurchaseInterest.buyer_id == citizen.id)
        .order_by(PurchaseInterest.created_at.desc())
    ).unique().all()
    return [
        PurchaseInterestResponse(
            id=interest.id,
            listing_id=interest.listing_id,
            property_title=interest.listing.property.title,
            buyer_name=interest.buyer.full_name,
            buyer_email=interest.buyer.email,
            message=interest.message,
            status=interest.status,
            created_at=interest.created_at,
        )
        for interest in interests
    ]


@router.post(
    "/marketplace/listings/{listing_id}/interest",
    response_model=PurchaseInterestResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_purchase_interest(
    listing_id: UUID,
    payload: PurchaseInterestCreate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> PurchaseInterestResponse:
    listing = database.scalar(
        select(MarketplaceListing)
        .options(joinedload(MarketplaceListing.property), joinedload(MarketplaceListing.seller))
        .where(MarketplaceListing.id == listing_id, MarketplaceListing.is_active)
    )
    if listing is None:
        raise HTTPException(status_code=404, detail="Active marketplace listing not found")
    if listing.seller_id == citizen.id:
        raise HTTPException(status_code=409, detail="You cannot express interest in your own listing")
    interest = PurchaseInterest(
        listing_id=listing.id,
        buyer_id=citizen.id,
        message=payload.message,
    )
    database.add(interest)
    try:
        database.commit()
    except IntegrityError as error:
        database.rollback()
        raise HTTPException(
            status_code=409, detail="You have already expressed interest in this listing"
        ) from error
    database.refresh(interest)
    return PurchaseInterestResponse(
        id=interest.id,
        listing_id=listing.id,
        property_title=listing.property.title,
        buyer_name=citizen.full_name,
        buyer_email=citizen.email,
        message=interest.message,
        status=interest.status,
        created_at=interest.created_at,
    )


@router.get(
    "/marketplace/listings/{listing_id}/interests",
    response_model=list[PurchaseInterestResponse],
)
def list_listing_interests(
    listing_id: UUID,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[PurchaseInterestResponse]:
    listing = database.scalar(
        select(MarketplaceListing)
        .options(joinedload(MarketplaceListing.property))
        .where(MarketplaceListing.id == listing_id, MarketplaceListing.seller_id == citizen.id)
    )
    if listing is None:
        raise HTTPException(status_code=404, detail="Your marketplace listing was not found")
    interests = database.scalars(
        select(PurchaseInterest)
        .options(joinedload(PurchaseInterest.buyer))
        .where(PurchaseInterest.listing_id == listing.id)
        .order_by(PurchaseInterest.created_at.desc())
    ).unique().all()
    return [
        PurchaseInterestResponse(
            id=interest.id,
            listing_id=listing.id,
            property_title=listing.property.title,
            buyer_name=interest.buyer.full_name,
            buyer_email=interest.buyer.email,
            message=interest.message,
            status=interest.status,
            created_at=interest.created_at,
        )
        for interest in interests
    ]


@router.post(
    "/ownership-transfers",
    response_model=OwnershipTransferRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def request_ownership_transfer(
    payload: OwnershipTransferRequestCreate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> OwnershipTransferRequestResponse:
    property_record = database.scalar(
        select(Property)
        .options(joinedload(Property.application))
        .where(Property.id == payload.property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Owned property not found")
    if property_record.application.status != ApplicationStatus.APPROVED:
        raise HTTPException(
            status_code=409, detail="Only officially approved properties can be transferred"
        )
    target_owner = database.scalar(
        select(User).where(User.email == payload.target_owner_email, User.role == UserRole.CITIZEN)
    )
    if target_owner is None:
        raise HTTPException(status_code=404, detail="Target citizen not found")
    if target_owner.id == citizen.id:
        raise HTTPException(status_code=409, detail="The target citizen already owns this property")

    transfer_request = OwnershipTransferRequest(
        property_id=property_record.id,
        requester_id=citizen.id,
        target_owner_id=target_owner.id,
    )
    database.add(transfer_request)
    try:
        database.flush()
        database.add(
            AuditLog(
                actor_id=citizen.id,
                action="ownership_transfer_requested",
                entity_type="ownership_transfer_request",
                entity_id=transfer_request.id,
                details={"property_id": str(property_record.id), "target_owner_id": str(target_owner.id)},
            )
        )
        database.commit()
    except IntegrityError as error:
        database.rollback()
        raise HTTPException(
            status_code=409, detail="An active ownership-transfer request already exists"
        ) from error
    transfer_request = database.scalar(
        select(OwnershipTransferRequest)
        .options(*transfer_request_options())
        .where(OwnershipTransferRequest.id == transfer_request.id)
    )
    return transfer_request_response(transfer_request)


@router.get(
    "/ownership-transfers/mine",
    response_model=list[OwnershipTransferRequestResponse],
)
def list_my_transfer_requests(
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[OwnershipTransferRequestResponse]:
    requests = database.scalars(
        select(OwnershipTransferRequest)
        .options(*transfer_request_options())
        .where(
            or_(
                OwnershipTransferRequest.requester_id == citizen.id,
                OwnershipTransferRequest.target_owner_id == citizen.id,
            )
        )
        .order_by(OwnershipTransferRequest.created_at.desc())
    ).unique().all()
    return [transfer_request_response(item) for item in requests]


@router.get(
    "/government/ownership-transfers",
    response_model=list[OwnershipTransferRequestResponse],
)
def list_transfer_requests_for_review(
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[OwnershipTransferRequestResponse]:
    del official
    requests = database.scalars(
        select(OwnershipTransferRequest)
        .options(*transfer_request_options())
        .order_by(OwnershipTransferRequest.created_at.desc())
    ).unique().all()
    return [transfer_request_response(item) for item in requests]


@router.post(
    "/government/ownership-transfers/{request_id}/decision",
    response_model=OwnershipTransferRequestResponse,
)
def decide_ownership_transfer(
    request_id: UUID,
    payload: OwnershipTransferDecision,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> OwnershipTransferRequestResponse:
    transfer_request = database.scalar(
        select(OwnershipTransferRequest)
        .options(
            *transfer_request_options(),
            joinedload(OwnershipTransferRequest.property).joinedload(Property.owner),
            joinedload(OwnershipTransferRequest.property).joinedload(Property.application),
            joinedload(OwnershipTransferRequest.property).selectinload(Property.marketplace_listings),
        )
        .where(OwnershipTransferRequest.id == request_id)
    )
    if transfer_request is None:
        raise HTTPException(status_code=404, detail="Ownership-transfer request not found")
    if payload.decision == "rejected":
        if transfer_request.status != OwnershipTransferStatus.PENDING:
            raise HTTPException(status_code=409, detail="Only pending requests can be rejected")
        transfer_request.status = OwnershipTransferStatus.REJECTED
        transfer_request.reviewed_by_id = official.id
        transfer_request.reviewed_at = datetime.now(UTC)
        transfer_request.decision_remark = payload.remark
        database.add(
            AuditLog(
                actor_id=official.id,
                action="ownership_transfer_rejected",
                entity_type="ownership_transfer_request",
                entity_id=transfer_request.id,
                details={"property_id": str(transfer_request.property_id), "remark": payload.remark},
            )
        )
        database.commit()
        return transfer_request_response(transfer_request)

    if transfer_request.status == OwnershipTransferStatus.COMPLETED:
        return transfer_request_response(transfer_request)
    if transfer_request.status not in (
        OwnershipTransferStatus.PENDING,
        OwnershipTransferStatus.APPROVED,
        OwnershipTransferStatus.FAILED,
    ):
        raise HTTPException(status_code=409, detail="This transfer request cannot be approved")
    property_record = transfer_request.property
    if property_record.owner_id != transfer_request.requester_id:
        raise HTTPException(status_code=409, detail="The requesting citizen no longer owns this property")
    if property_record.application.status != ApplicationStatus.APPROVED:
        raise HTTPException(status_code=409, detail="The property registration is not approved")

    transfer_request.status = OwnershipTransferStatus.APPROVED
    transfer_request.reviewed_by_id = official.id
    transfer_request.reviewed_at = datetime.now(UTC)
    transfer_request.decision_remark = payload.remark
    database.add(
        AuditLog(
            actor_id=official.id,
            action="ownership_transfer_approved",
            entity_type="ownership_transfer_request",
            entity_id=transfer_request.id,
            details={"property_id": str(property_record.id), "remark": payload.remark},
        )
    )
    database.commit()

    registration = transaction_service.confirmed_registration(database, property_record.id)
    if registration is None:
        pending_registration = database.scalar(
            select(BlockchainTransaction.id)
            .where(
                BlockchainTransaction.property_id == property_record.id,
                BlockchainTransaction.transaction_type == BlockchainTransactionType.REGISTRATION,
                BlockchainTransaction.status == BlockchainTransactionStatus.PENDING,
            )
            .limit(1)
        )
        if pending_registration is not None:
            raise HTTPException(
                status_code=409,
                detail="Blockchain registration is pending; retry the transfer after it resolves",
            )
        property_record.owner_id = transfer_request.target_owner_id
        transfer_request.status = OwnershipTransferStatus.COMPLETED
        transfer_request.completed_at = datetime.now(UTC)
        for listing in property_record.marketplace_listings:
            listing.is_active = False
        database.add(
            AuditLog(
                actor_id=official.id,
                action="ownership_transfer_completed",
                entity_type="ownership_transfer_request",
                entity_id=transfer_request.id,
                details={"property_id": str(property_record.id), "blockchain": "not_registered"},
            )
        )
        database.commit()
    else:
        try:
            client = blockchain_service.BlockchainClient()
        except blockchain_service.BlockchainError as error:
            raise HTTPException(status_code=503, detail=str(error)) from error
        try:
            transaction = transaction_service.reserve_transaction(
                database,
                property_record=property_record,
                initiated_by=official,
                transaction_type=BlockchainTransactionType.OWNERSHIP_TRANSFER,
                previous_owner_id=property_record.owner_id,
                target_owner_id=transfer_request.target_owner_id,
                transfer_request_id=transfer_request.id,
                signer_address=client.signer_address,
                contract_address=client.contract_address,
            )
        except transaction_service.BlockchainOperationConflict as error:
            raise HTTPException(status_code=409, detail=str(error)) from error
        try:
            function = client.transfer_ownership(
                blockchain_service.opaque_reference("property", str(property_record.id)),
                blockchain_service.opaque_reference("owner", str(transfer_request.target_owner_id)),
            )
        except blockchain_service.BlockchainError as error:
            raise HTTPException(status_code=503, detail=str(error)) from error
        transaction_service.execute_transaction(
            database,
            transaction,
            client,
            function,
            settings.blockchain_receipt_timeout_seconds,
        )

    refreshed = database.scalar(
        select(OwnershipTransferRequest)
        .options(*transfer_request_options())
        .where(OwnershipTransferRequest.id == request_id)
    )
    return transfer_request_response(refreshed)


@router.get("/taxes/mine", response_model=list[PropertyTaxResponse])
def list_my_property_taxes(
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[PropertyTaxResponse]:
    taxes = database.scalars(
        select(PropertyTax)
        .options(joinedload(PropertyTax.property))
        .join(Property)
        .where(Property.owner_id == citizen.id)
        .order_by(PropertyTax.tax_year.desc(), Property.title.asc())
    ).unique().all()
    return [tax_response(tax) for tax in taxes]


@router.get("/government/taxes", response_model=list[PropertyTaxResponse])
def list_all_property_taxes(
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[PropertyTaxResponse]:
    del official
    taxes = database.scalars(
        select(PropertyTax)
        .options(joinedload(PropertyTax.property))
        .order_by(PropertyTax.tax_year.desc(), PropertyTax.created_at.desc())
    ).unique().all()
    return [tax_response(tax) for tax in taxes]


@router.post(
    "/government/taxes",
    response_model=PropertyTaxResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_property_tax(
    payload: PropertyTaxCreate,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> PropertyTaxResponse:
    property_record = database.get(Property, payload.property_id)
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    tax = PropertyTax(created_by_id=official.id, **payload.model_dump())
    database.add(tax)
    try:
        database.commit()
    except IntegrityError as error:
        database.rollback()
        raise HTTPException(
            status_code=409, detail="A tax record already exists for this property and year"
        ) from error
    database.refresh(tax)
    tax.property = property_record
    return tax_response(tax)


@router.patch("/government/taxes/{tax_id}", response_model=PropertyTaxResponse)
def update_property_tax_status(
    tax_id: UUID,
    payload: PropertyTaxPaymentUpdate,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> PropertyTaxResponse:
    del official
    tax = database.scalar(
        select(PropertyTax)
        .options(joinedload(PropertyTax.property))
        .where(PropertyTax.id == tax_id)
    )
    if tax is None:
        raise HTTPException(status_code=404, detail="Tax record not found")
    tax.payment_status = payload.payment_status
    database.commit()
    return tax_response(tax)


@router.get("/notices", response_model=list[GovernmentNoticeResponse])
def list_my_government_notices(
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> list[GovernmentNoticeResponse]:
    notices = database.scalars(
        select(GovernmentNotice)
        .options(joinedload(GovernmentNotice.property))
        .outerjoin(Property, GovernmentNotice.property_id == Property.id)
        .where(or_(GovernmentNotice.property_id.is_(None), Property.owner_id == citizen.id))
        .order_by(GovernmentNotice.created_at.desc())
    ).unique().all()
    return [notice_response(notice) for notice in notices]


@router.get("/government/notices", response_model=list[GovernmentNoticeResponse])
def list_all_government_notices(
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> list[GovernmentNoticeResponse]:
    del official
    notices = database.scalars(
        select(GovernmentNotice)
        .options(joinedload(GovernmentNotice.property))
        .order_by(GovernmentNotice.created_at.desc())
    ).unique().all()
    return [notice_response(notice) for notice in notices]


@router.post(
    "/government/notices",
    response_model=GovernmentNoticeResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_government_notice(
    payload: GovernmentNoticeCreate,
    official: User = Depends(require_role(UserRole.GOVERNMENT)),
    database: Session = Depends(get_db),
) -> GovernmentNoticeResponse:
    property_record = None
    if payload.property_id is not None:
        property_record = database.get(Property, payload.property_id)
        if property_record is None:
            raise HTTPException(status_code=404, detail="Property not found")
    notice = GovernmentNotice(created_by_id=official.id, **payload.model_dump())
    database.add(notice)
    database.commit()
    database.refresh(notice)
    notice.property = property_record
    return notice_response(notice)
