from collections.abc import Iterable
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.api.routes import blockchain as blockchain_routes
from app.core.security import hash_password
from app.db import SessionLocal
from app.models import BlockchainTransaction, Property, User, UserRole
from app.services.blockchain import (
    SignedTransaction,
    TransactionReceipt,
    document_manifest_hash,
    opaque_reference,
)

PDF_BYTES = b"%PDF-1.7\nExample land registration document"
CID = "bafybeigdyrzt5sfp7udm7hu76uhail5act5jezwz3x4nqly7xytlqul5xu"


class FakeBlockchainClient:
    signer_address = "0x" + "11" * 20
    contract_address = "0x" + "22" * 20

    def __init__(self, receipts: Iterable[TransactionReceipt | None] = ()) -> None:
        self.receipts = list(receipts)
        self.prepare_count = 0
        self.broadcast_hashes: list[str] = []
        self.on_chain_document_hash = bytes(32)

    def register_property(self, *_args: bytes) -> str:
        return "register"

    def transfer_ownership(self, *_args: bytes) -> str:
        return "transfer"

    def update_document_hash(self, *_args: bytes) -> str:
        return "document-hash"

    def prepare_transaction(self, _function: Any) -> SignedTransaction:
        self.prepare_count += 1
        return SignedTransaction(
            transaction_hash=f"0x{self.prepare_count:02x}" + f"{self.prepare_count:02x}" * 31,
            raw_transaction=f"signed-transaction-{self.prepare_count}".encode(),
        )

    def broadcast_transaction(self, signed_transaction: SignedTransaction) -> None:
        self.broadcast_hashes.append(signed_transaction.transaction_hash)

    def wait_for_receipt(self, _transaction_hash: str, _timeout: float) -> TransactionReceipt | None:
        return self.receipts.pop(0) if self.receipts else None

    def verify_property(self, _property_reference: bytes) -> tuple[bool, bytes, bytes]:
        return True, bytes(32), self.on_chain_document_hash

    def property_history(self, _property_reference: bytes) -> list[bytes]:
        return []


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_citizen(client: TestClient, email: str) -> tuple[str, str]:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={
            "full_name": email.split("@", 1)[0].replace("-", " ").title(),
            "email": email,
            "password": "safe-password-123",
        },
    )
    assert response.status_code == 201
    return response.json()["access_token"], response.json()["user"]["id"]


def create_official(client: TestClient) -> str:
    with SessionLocal() as database:
        database.add(
            User(
                full_name="Blockchain Registrar",
                email="blockchain-official@example.com",
                password_hash=hash_password("safe-password-123"),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    response = client.post(
        "/api/v1/auth/government/login",
        json={"email": "blockchain-official@example.com", "password": "safe-password-123"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def create_application(
    client: TestClient, citizen_token: str, official_token: str, *, with_document: bool = True
) -> tuple[str, str, str]:
    property_response = client.post(
        "/api/v1/properties",
        headers=headers(citizen_token),
        json={
            "title": "Green Acres Plot 12",
            "property_type": "Residential plot",
            "address": "12 Green Acres Road, Pune, Maharashtra",
            "area_sq_meters": 325.5,
            "description": "Property supporting blockchain tests.",
        },
    )
    assert property_response.status_code == 201
    property_id = property_response.json()["id"]
    if with_document:
        document_response = client.post(
            f"/api/v1/properties/{property_id}/documents",
            headers=headers(citizen_token),
            data={"document_type": "sale_deed"},
            files={"uploaded_file": ("sale-deed.pdf", PDF_BYTES, "application/pdf")},
        )
        assert document_response.status_code == 201
    submitted = client.post(
        f"/api/v1/properties/{property_id}/registration", headers=headers(citizen_token)
    )
    assert submitted.status_code == 200
    decision = client.post(
        f"/api/v1/government/applications/{submitted.json()['id']}/decision",
        headers=headers(official_token),
        json={"decision": "approved", "remark": "Documents reviewed and approved."},
    )
    assert decision.status_code == 200
    return property_id, submitted.json()["id"], property_response.json()["title"]


def test_opaque_references_and_document_manifest_are_deterministic() -> None:
    first = "a" * 64
    second = "b" * 64
    assert len(opaque_reference("property", "public-property-id")) == 32
    assert opaque_reference("property", "public-property-id") != b"public-property-id"
    assert document_manifest_hash([first, second]) == document_manifest_hash([second, first])
    assert document_manifest_hash([first, second]) != document_manifest_hash([first, "c" * 64])
    with pytest.raises(ValueError, match="valid hexadecimal"):
        document_manifest_hash(["not-a-sha256"])


def test_only_approved_official_requests_with_documents_are_eligible(
    client: TestClient, monkeypatch: Any
) -> None:
    from app.services import documents

    monkeypatch.setattr(documents, "upload_to_ipfs", lambda _data: CID)
    citizen_token, _ = create_citizen(client, "chain-approval-citizen@example.com")
    official_token = create_official(client)
    property_id, application_id, _ = create_application(
        client, citizen_token, official_token, with_document=False
    )

    fake = FakeBlockchainClient()
    monkeypatch.setattr(blockchain_routes.blockchain_service, "BlockchainClient", lambda: fake)
    registration_url = f"/api/v1/government/blockchain/applications/{application_id}/register"
    assert client.post(registration_url, headers=headers(citizen_token)).status_code == 403
    assert client.post(registration_url, headers=headers(official_token)).status_code == 409
    assert client.get(
        "/api/v1/government/blockchain/eligible-applications", headers=headers(official_token)
    ).json() == []
    assert fake.prepare_count == 0
    assert client.get("/api/v1/properties", headers=headers(citizen_token)).json()[0]["id"] == property_id


def test_approved_registration_is_confirmed_only_after_a_successful_receipt(
    client: TestClient, monkeypatch: Any
) -> None:
    from app.services import documents

    monkeypatch.setattr(documents, "upload_to_ipfs", lambda _data: CID)
    citizen_token, _ = create_citizen(client, "chain-registration-citizen@example.com")
    official_token = create_official(client)
    property_id, application_id, _ = create_application(client, citizen_token, official_token)
    fake = FakeBlockchainClient([TransactionReceipt(successful=True, block_number=19)])
    monkeypatch.setattr(blockchain_routes.blockchain_service, "BlockchainClient", lambda: fake)

    eligible = client.get(
        "/api/v1/government/blockchain/eligible-applications", headers=headers(official_token)
    )
    assert eligible.status_code == 200
    assert eligible.json()[0]["id"] == application_id

    response = client.post(
        f"/api/v1/government/blockchain/applications/{application_id}/register",
        headers=headers(official_token),
    )
    assert response.status_code == 200
    assert response.json()["status"] == "confirmed"
    assert response.json()["block_number"] == 19
    assert response.json()["transaction_hash"] is not None
    citizen_properties = client.get("/api/v1/properties", headers=headers(citizen_token)).json()
    assert citizen_properties[0]["id"] == property_id
    assert citizen_properties[0]["blockchain_status"] == "confirmed"
    registered_properties_url = "/api/v1/government/blockchain/registered-properties"
    assert client.get(
        registered_properties_url, headers=headers(citizen_token)
    ).status_code == 403
    registered_properties = client.get(
        registered_properties_url, headers=headers(official_token)
    )
    assert registered_properties.status_code == 200
    assert registered_properties.json()[0]["id"] == property_id
    fake.on_chain_document_hash = bytes.fromhex(response.json()["document_hash"])
    verification = client.get(
        f"/api/v1/properties/{property_id}/blockchain-verification",
        headers=headers(citizen_token),
    )
    assert verification.status_code == 200
    assert verification.json()["integrity_verified"] is True
    assert len(client.get(
        "/api/v1/government/blockchain/transactions", headers=headers(official_token)
    ).json()) == 1

    with SessionLocal() as database:
        transaction = database.query(BlockchainTransaction).one()
        assert transaction.status.value == "confirmed"
        assert transaction.raw_transaction is None


def test_reverted_registration_is_recorded_as_failed_and_can_be_retried(
    client: TestClient, monkeypatch: Any
) -> None:
    from app.services import documents

    monkeypatch.setattr(documents, "upload_to_ipfs", lambda _data: CID)
    citizen_token, _ = create_citizen(client, "chain-retry-citizen@example.com")
    official_token = create_official(client)
    property_id, application_id, _ = create_application(client, citizen_token, official_token)
    fake = FakeBlockchainClient(
        [
            TransactionReceipt(successful=False, block_number=25),
            TransactionReceipt(successful=True, block_number=26),
        ]
    )
    monkeypatch.setattr(blockchain_routes.blockchain_service, "BlockchainClient", lambda: fake)
    registration_url = (
        f"/api/v1/government/blockchain/applications/{application_id}/register"
    )

    failed = client.post(registration_url, headers=headers(official_token))
    assert failed.json()["status"] == "failed"
    assert failed.json()["error_message"] == "Blockchain transaction reverted"
    citizen_property = client.get(
        "/api/v1/properties", headers=headers(citizen_token)
    ).json()[0]
    assert citizen_property["id"] == property_id
    assert citizen_property["blockchain_status"] == "failed"

    retried = client.post(registration_url, headers=headers(official_token))
    assert retried.json()["status"] == "confirmed"
    assert retried.json()["transaction_hash"] != failed.json()["transaction_hash"]
    assert fake.prepare_count == 2
    with SessionLocal() as database:
        stored_transactions = database.query(BlockchainTransaction).all()
        assert [transaction.status.value for transaction in stored_transactions] == [
            "failed",
            "confirmed",
        ]


def test_approved_transfer_retries_the_same_pending_transaction_and_updates_owner_after_confirmation(
    client: TestClient, monkeypatch: Any
) -> None:
    from app.services import documents

    monkeypatch.setattr(documents, "upload_to_ipfs", lambda _data: CID)
    citizen_token, original_owner_id = create_citizen(client, "chain-owner@example.com")
    recipient_token, recipient_id = create_citizen(client, "chain-recipient@example.com")
    official_token = create_official(client)
    property_id, application_id, _ = create_application(client, citizen_token, official_token)
    fake = FakeBlockchainClient(
        [
            TransactionReceipt(successful=True, block_number=20),
            None,
            TransactionReceipt(successful=True, block_number=21),
        ]
    )
    monkeypatch.setattr(blockchain_routes.blockchain_service, "BlockchainClient", lambda: fake)
    registration = client.post(
        f"/api/v1/government/blockchain/applications/{application_id}/register",
        headers=headers(official_token),
    )
    assert registration.json()["status"] == "confirmed"

    transfer_request = client.post(
        "/api/v1/ownership-transfers",
        headers=headers(citizen_token),
        json={"property_id": property_id, "target_owner_email": "chain-recipient@example.com"},
    )
    assert transfer_request.status_code == 201
    request_id = transfer_request.json()["id"]
    decision_url = f"/api/v1/government/ownership-transfers/{request_id}/decision"
    payload = {"decision": "approved", "remark": "Transfer verified and approved."}
    assert client.post(decision_url, headers=headers(citizen_token), json=payload).status_code == 403
    assert client.post(
        f"/api/v1/government/blockchain/properties/{property_id}/transfer",
        headers=headers(official_token),
        json={"target_owner_id": recipient_id},
    ).status_code == 404

    pending = client.post(decision_url, headers=headers(official_token), json=payload)
    assert pending.status_code == 200
    assert pending.json()["status"] == "approved"
    assert pending.json()["blockchain_transaction_status"] == "pending"
    assert client.get("/api/v1/properties", headers=headers(citizen_token)).json()[0]["id"] == property_id
    assert client.get("/api/v1/properties", headers=headers(recipient_token)).json() == []

    confirmed = client.post(decision_url, headers=headers(official_token), json=payload)
    assert confirmed.json()["status"] == "completed"
    assert confirmed.json()["blockchain_transaction_status"] == "confirmed"
    assert confirmed.json()["blockchain_transaction_hash"] is not None
    assert fake.prepare_count == 2
    assert fake.broadcast_hashes[-1] == fake.broadcast_hashes[-2]

    recipient_properties = client.get("/api/v1/properties", headers=headers(recipient_token))
    assert recipient_properties.status_code == 200
    assert recipient_properties.json()[0]["id"] == property_id
    with SessionLocal() as database:
        property_record = database.get(Property, UUID(property_id))
        assert property_record is not None
        assert str(property_record.owner_id) == recipient_id
        assert str(property_record.owner_id) != original_owner_id
