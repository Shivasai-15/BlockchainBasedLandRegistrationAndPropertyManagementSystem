from typing import Self

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.db import SessionLocal
from app.models import User, UserRole
from app.services import documents

PDF_BYTES = b"%PDF-1.7\nExample land registration document"
CID = "bafybeigdyrzt5sfp7udm7hu76uhail5act5jezwz3x4nqly7xytlqul5xu"


def authorization(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_citizen(client: TestClient, email: str) -> str:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={"full_name": "Asha Citizen", "email": email, "password": "safe-password-123"},
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def create_property(client: TestClient, token: str) -> str:
    response = client.post(
        "/api/v1/properties",
        headers=authorization(token),
        json={
            "title": "Green Acres Plot 12",
            "property_type": "Residential plot",
            "address": "12 Green Acres Road, Pune, Maharashtra",
            "area_sq_meters": 325.5,
            "description": "Property supporting document tests.",
        },
    )
    assert response.status_code == 201
    return response.json()["id"]


def create_official(client: TestClient) -> str:
    with SessionLocal() as database:
        database.add(
            User(
                full_name="Review Officer",
                email="documents-official@example.com",
                password_hash=hash_password("safe-password-123"),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    response = client.post(
        "/api/v1/auth/government/login",
        json={"email": "documents-official@example.com", "password": "safe-password-123"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def upload_document(client: TestClient, token: str, property_id: str) -> dict[str, object]:
    return client.post(
        f"/api/v1/properties/{property_id}/documents",
        headers=authorization(token),
        data={"document_type": "sale_deed"},
        files={"uploaded_file": ("sale-deed.pdf", PDF_BYTES, "application/pdf")},
    ).json()


def test_document_encryption_integrity_and_file_validation() -> None:
    key = documents.encryption_key()
    encrypted = documents.encrypt_document(PDF_BYTES, key)
    assert encrypted != PDF_BYTES
    assert documents.decrypt_document(encrypted, key) == PDF_BYTES
    assert documents.encrypt_document(PDF_BYTES, key) != encrypted
    assert documents.verify_encrypted_hash(encrypted, documents.encrypted_hash(encrypted))
    assert not documents.verify_encrypted_hash(encrypted + b"tampered", documents.encrypted_hash(encrypted))
    with pytest.raises(documents.DocumentIntegrityError):
        documents.decrypt_document(encrypted[:-1] + bytes([encrypted[-1] ^ 1]), key)

    filename, mime_type = documents.validate_document("land-record.pdf", "application/pdf", PDF_BYTES)
    assert filename == "land-record.pdf"
    assert mime_type == "application/pdf"
    assert documents.validate_document("map.png", "image/png", b"\x89PNG\r\n\x1a\nmap")[1] == "image/png"
    assert documents.validate_document("scan.jpeg", "image/jpeg", b"\xff\xd8\xffscan")[1] == "image/jpeg"
    with pytest.raises(documents.DocumentValidationError, match="Only PDF"):
        documents.validate_document("record.txt", "text/plain", b"text")
    with pytest.raises(documents.DocumentValidationError, match="contents"):
        documents.validate_document("record.pdf", "application/pdf", b"not a PDF")
    with pytest.raises(documents.DocumentValidationError, match="empty"):
        documents.validate_document("empty.pdf", "application/pdf", b"")
    with pytest.raises(documents.DocumentValidationError, match="configured upload limit"):
        documents.validate_document(
            "large.pdf",
            "application/pdf",
            b"%PDF-" + b"0" * documents.MAX_DOCUMENT_SIZE,
        )


def test_document_upload_persists_metadata_and_authorized_retrieval(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    encrypted_uploads: list[bytes] = []

    def store_encrypted(data: bytes) -> str:
        encrypted_uploads.append(data)
        return CID

    monkeypatch.setattr(documents, "upload_to_ipfs", store_encrypted)
    monkeypatch.setattr(documents, "fetch_from_ipfs", lambda _cid: encrypted_uploads[-1])

    owner_token = create_citizen(client, "document-owner@example.com")
    property_id = create_property(client, owner_token)
    uploaded = client.post(
        f"/api/v1/properties/{property_id}/documents",
        headers=authorization(owner_token),
        data={"document_type": "sale_deed"},
        files={"uploaded_file": ("sale-deed.pdf", PDF_BYTES, "application/pdf")},
    )
    assert uploaded.status_code == 201
    metadata = uploaded.json()
    assert metadata["property_id"] == property_id
    assert metadata["ipfs_cid"] == CID
    assert len(metadata["encrypted_document_hash"]) == 64
    assert metadata["document_type"] == "sale_deed"
    assert encrypted_uploads[0] != PDF_BYTES

    listed = client.get("/api/v1/properties", headers=authorization(owner_token))
    assert listed.json()[0]["documents"][0]["id"] == metadata["id"]
    retrieved = client.get(
        f"/api/v1/documents/{metadata['id']}/content",
        headers=authorization(owner_token),
    )
    assert retrieved.status_code == 200
    assert retrieved.content == PDF_BYTES


def test_document_access_requires_owner_or_non_draft_official_permission(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    encrypted_uploads: list[bytes] = []
    monkeypatch.setattr(
        documents,
        "upload_to_ipfs",
        lambda data: encrypted_uploads.append(data) or CID,
    )
    monkeypatch.setattr(documents, "fetch_from_ipfs", lambda _cid: encrypted_uploads[-1])

    owner_token = create_citizen(client, "owner-permissions@example.com")
    other_token = create_citizen(client, "other-permissions@example.com")
    property_id = create_property(client, owner_token)
    metadata = upload_document(client, owner_token, property_id)
    official_token = create_official(client)

    document_url = f"/api/v1/documents/{metadata['id']}/content"
    official_upload = client.post(
        f"/api/v1/properties/{property_id}/documents",
        headers=authorization(official_token),
        data={"document_type": "sale_deed"},
        files={"uploaded_file": ("sale-deed.pdf", PDF_BYTES, "application/pdf")},
    )
    assert official_upload.status_code == 403
    assert client.get(document_url, headers=authorization(other_token)).status_code == 404
    assert client.get(document_url, headers=authorization(official_token)).status_code == 404
    assert client.get(
        f"/api/v1/properties/{property_id}/documents",
        headers=authorization(other_token),
    ).status_code == 404

    submitted = client.post(
        f"/api/v1/properties/{property_id}/registration",
        headers=authorization(owner_token),
    )
    assert submitted.status_code == 200
    application = client.get(
        "/api/v1/government/applications",
        headers=authorization(official_token),
    ).json()[0]
    assert application["documents"][0]["id"] == metadata["id"]
    assert client.get(document_url, headers=authorization(official_token)).status_code == 200


def test_corrupt_ipfs_content_is_rejected(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(documents, "upload_to_ipfs", lambda _data: CID)
    owner_token = create_citizen(client, "integrity@example.com")
    property_id = create_property(client, owner_token)
    metadata = upload_document(client, owner_token, property_id)
    monkeypatch.setattr(documents, "fetch_from_ipfs", lambda _cid: b"tampered content")

    retrieved = client.get(
        f"/api/v1/documents/{metadata['id']}/content",
        headers=authorization(owner_token),
    )
    assert retrieved.status_code == 502
    assert retrieved.json()["detail"] == "Document integrity verification failed"


def test_failed_ipfs_upload_is_not_recorded_as_success(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail_upload(_data: bytes) -> str:
        raise documents.IPFSServiceError("Unable to upload the encrypted document to IPFS")

    monkeypatch.setattr(documents, "upload_to_ipfs", fail_upload)
    owner_token = create_citizen(client, "ipfs-failure@example.com")
    property_id = create_property(client, owner_token)

    response = client.post(
        f"/api/v1/properties/{property_id}/documents",
        headers=authorization(owner_token),
        data={"document_type": "sale_deed"},
        files={"uploaded_file": ("sale-deed.pdf", PDF_BYTES, "application/pdf")},
    )
    assert response.status_code == 502
    assert client.get("/api/v1/properties", headers=authorization(owner_token)).json()[0]["documents"] == []


def test_ipfs_connection_errors_are_reported(monkeypatch: pytest.MonkeyPatch) -> None:
    class UnavailableClient:
        def __init__(self, **_kwargs: object) -> None:
            pass

        def __enter__(self) -> Self:
            return self

        def __exit__(self, *_args: object) -> None:
            return None

        def post(self, *_args: object, **_kwargs: object) -> httpx.Response:
            raise httpx.ConnectError("Kubo is offline")

    monkeypatch.setattr(documents.httpx, "Client", UnavailableClient)
    with pytest.raises(documents.IPFSServiceError, match="Unable to upload"):
        documents.upload_to_ipfs(b"encrypted bytes")


def test_ipfs_adapter_uses_kubo_and_requires_a_confirmed_cid(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client_type = httpx.Client

    def kubo_response(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/add"):
            assert request.method == "POST"
            assert request.url.params["pin"] == "true"
            assert b"encrypted bytes" in request.content
            return httpx.Response(200, json={"Hash": CID})
        assert request.url.path.endswith("/cat")
        assert request.url.params["arg"] == CID
        return httpx.Response(200, content=b"encrypted bytes")

    def mock_client(**kwargs: object) -> httpx.Client:
        return client_type(transport=httpx.MockTransport(kubo_response), **kwargs)

    monkeypatch.setattr(documents.httpx, "Client", mock_client)
    assert documents.upload_to_ipfs(b"encrypted bytes") == CID
    assert documents.fetch_from_ipfs(CID) == b"encrypted bytes"

    def missing_cid(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={})

    monkeypatch.setattr(
        documents.httpx,
        "Client",
        lambda **kwargs: client_type(transport=httpx.MockTransport(missing_cid), **kwargs),
    )
    with pytest.raises(documents.IPFSServiceError, match="valid content identifier"):
        documents.upload_to_ipfs(b"encrypted bytes")
