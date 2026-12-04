from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.db import SessionLocal
from app.models import User, UserRole


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_citizen(client: TestClient, email: str) -> str:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={
            "full_name": email.split("@", 1)[0].replace("-", " ").title(),
            "email": email,
            "password": "safe-password-123",
        },
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def register_official(client: TestClient) -> str:
    with SessionLocal() as database:
        database.add(
            User(
                full_name="Phase Seven Official",
                email="phase-seven-official@example.com",
                password_hash=hash_password("safe-password-123"),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    response = client.post(
        "/api/v1/auth/government/login",
        json={
            "email": "phase-seven-official@example.com",
            "password": "safe-password-123",
        },
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def create_property(client: TestClient, token: str, title: str = "Phase Seven Property") -> str:
    response = client.post(
        "/api/v1/properties",
        headers=headers(token),
        json={
            "title": title,
            "property_type": "Residential plot",
            "address": "123 Test Road, Pune, Maharashtra",
            "area_sq_meters": 400,
            "description": "Property for Phase 7 tests.",
        },
    )
    assert response.status_code == 201
    return response.json()["id"]


def approve_property(client: TestClient, citizen_token: str, official_token: str) -> str:
    property_id = create_property(client, citizen_token)
    submitted = client.post(
        f"/api/v1/properties/{property_id}/registration",
        headers=headers(citizen_token),
    )
    assert submitted.status_code == 200
    decision = client.post(
        f"/api/v1/government/applications/{submitted.json()['id']}/decision",
        headers=headers(official_token),
        json={"decision": "approved", "remark": "Registration is approved."},
    )
    assert decision.status_code == 200
    return property_id


def test_marketplace_requires_approved_owned_property_and_restricts_interest(
    client: TestClient,
) -> None:
    seller_token = register_citizen(client, "phase7-seller@example.com")
    buyer_token = register_citizen(client, "phase7-buyer@example.com")
    official_token = register_official(client)
    draft_property_id = create_property(client, seller_token, "Draft property")

    draft_listing = client.post(
        "/api/v1/marketplace/listings",
        headers=headers(seller_token),
        json={"property_id": draft_property_id, "asking_price": "125000.00"},
    )
    assert draft_listing.status_code == 409

    property_id = approve_property(client, seller_token, official_token)
    listing = client.post(
        "/api/v1/marketplace/listings",
        headers=headers(seller_token),
        json={"property_id": property_id, "asking_price": "125000.00"},
    )
    assert listing.status_code == 201
    assert listing.json()["asking_price"] == 125000
    assert client.post(
        "/api/v1/marketplace/listings",
        headers=headers(seller_token),
        json={"property_id": property_id, "asking_price": 130000},
    ).status_code == 409
    assert client.post(
        f"/api/v1/marketplace/listings/{listing.json()['id']}/interest",
        headers=headers(seller_token),
        json={"message": "Interested"},
    ).status_code == 409

    interest_url = f"/api/v1/marketplace/listings/{listing.json()['id']}/interest"
    interest = client.post(
        interest_url, headers=headers(buyer_token), json={"message": "Please contact me."}
    )
    assert interest.status_code == 201
    assert interest.json()["buyer_email"] == "phase7-buyer@example.com"
    assert client.post(
        interest_url, headers=headers(buyer_token), json={"message": "Another request."}
    ).status_code == 409
    seller_interests = client.get(
        f"/api/v1/marketplace/listings/{listing.json()['id']}/interests",
        headers=headers(seller_token),
    )
    assert seller_interests.status_code == 200
    assert len(seller_interests.json()) == 1
    assert client.get(
        f"/api/v1/marketplace/listings/{listing.json()['id']}/interests",
        headers=headers(buyer_token),
    ).status_code == 404


def test_transfer_requires_official_review_and_only_changes_owner_after_approval(
    client: TestClient,
) -> None:
    owner_token = register_citizen(client, "phase7-owner@example.com")
    target_token = register_citizen(client, "phase7-target@example.com")
    unrelated_token = register_citizen(client, "phase7-unrelated@example.com")
    official_token = register_official(client)
    property_id = approve_property(client, owner_token, official_token)
    request = client.post(
        "/api/v1/ownership-transfers",
        headers=headers(owner_token),
        json={"property_id": property_id, "target_owner_email": " PHASE7-TARGET@example.com "},
    )
    assert request.status_code == 201
    request_id = request.json()["id"]
    assert request.json()["status"] == "pending"
    assert client.get("/api/v1/properties", headers=headers(target_token)).json() == []
    assert client.get(
        "/api/v1/ownership-transfers/mine", headers=headers(unrelated_token)
    ).json() == []
    assert client.post(
        f"/api/v1/government/ownership-transfers/{request_id}/decision",
        headers=headers(owner_token),
        json={"decision": "approved", "remark": "Approved."},
    ).status_code == 403

    rejected = client.post(
        f"/api/v1/government/ownership-transfers/{request_id}/decision",
        headers=headers(official_token),
        json={"decision": "rejected", "remark": "Documents need review."},
    )
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"
    assert client.get("/api/v1/properties", headers=headers(owner_token)).json()[0]["id"] == property_id


def test_approved_unregistered_transfer_changes_owner_only_after_official_approval(
    client: TestClient,
) -> None:
    owner_token = register_citizen(client, "phase7-offchain-owner@example.com")
    target_token = register_citizen(client, "phase7-offchain-target@example.com")
    official_token = register_official(client)
    property_id = approve_property(client, owner_token, official_token)
    request = client.post(
        "/api/v1/ownership-transfers",
        headers=headers(owner_token),
        json={"property_id": property_id, "target_owner_email": "phase7-offchain-target@example.com"},
    )
    request_id = request.json()["id"]

    response = client.post(
        f"/api/v1/government/ownership-transfers/{request_id}/decision",
        headers=headers(official_token),
        json={"decision": "approved", "remark": "Verified and approved."},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "completed"
    assert response.json()["blockchain_transaction_status"] is None
    assert client.get("/api/v1/properties", headers=headers(owner_token)).json() == []
    assert client.get("/api/v1/properties", headers=headers(target_token)).json()[0]["id"] == property_id


def test_tax_and_notice_access_is_limited_to_property_owner(client: TestClient) -> None:
    owner_token = register_citizen(client, "phase7-tax-owner@example.com")
    other_token = register_citizen(client, "phase7-tax-other@example.com")
    official_token = register_official(client)
    property_id = create_property(client, owner_token, "Taxed property")

    tax = client.post(
        "/api/v1/government/taxes",
        headers=headers(official_token),
        json={
            "property_id": property_id,
            "tax_year": 2026,
            "amount": "850.50",
            "payment_status": "unpaid",
        },
    )
    assert tax.status_code == 201
    assert client.post(
        "/api/v1/government/taxes",
        headers=headers(owner_token),
        json={
            "property_id": property_id,
            "tax_year": 2027,
            "amount": 900,
        },
    ).status_code == 403
    assert client.get("/api/v1/taxes/mine", headers=headers(owner_token)).json()[0]["id"] == tax.json()["id"]
    assert client.get("/api/v1/taxes/mine", headers=headers(other_token)).json() == []
    assert client.post(
        "/api/v1/government/taxes",
        headers=headers(official_token),
        json={"property_id": property_id, "tax_year": 2026, "amount": 850.50},
    ).status_code == 409

    targeted_notice = client.post(
        "/api/v1/government/notices",
        headers=headers(official_token),
        json={
            "property_id": property_id,
            "title": "Property inspection",
            "body": "An inspection is scheduled for next week.",
        },
    )
    global_notice = client.post(
        "/api/v1/government/notices",
        headers=headers(official_token),
        json={
            "title": "Office hours",
            "body": "The registry office will open at 10 AM.",
        },
    )
    assert targeted_notice.status_code == 201
    assert global_notice.status_code == 201
    owner_notices = client.get("/api/v1/notices", headers=headers(owner_token)).json()
    other_notices = client.get("/api/v1/notices", headers=headers(other_token)).json()
    assert {item["id"] for item in owner_notices} == {
        targeted_notice.json()["id"],
        global_notice.json()["id"],
    }
    assert [item["id"] for item in other_notices] == [global_notice.json()["id"]]
