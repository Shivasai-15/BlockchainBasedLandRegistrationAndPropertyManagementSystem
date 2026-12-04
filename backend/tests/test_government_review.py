from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.db import SessionLocal
from app.models import User, UserRole


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_citizen_and_submission(client: TestClient) -> tuple[str, str]:
    citizen = client.post(
        "/api/v1/auth/citizen/register",
        json={"full_name": "Asha Citizen", "email": "asha@example.com", "password": "safe-password-123"},
    ).json()
    token = citizen["access_token"]
    property_response = client.post(
        "/api/v1/properties",
        headers=headers(token),
        json={
            "title": "Green Acres Plot 12",
            "property_type": "Residential plot",
            "address": "12 Green Acres Road, Pune, Maharashtra",
            "area_sq_meters": 325.5,
            "description": "Corner plot near the community park.",
        },
    ).json()
    client.post(f"/api/v1/properties/{property_response['id']}/registration", headers=headers(token))
    return token, property_response["id"]


def create_official_and_login(client: TestClient) -> str:
    with SessionLocal() as database:
        database.add(
            User(
                full_name="Review Officer",
                email="official@example.com",
                password_hash=hash_password("safe-password-123"),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    response = client.post(
        "/api/v1/auth/government/login",
        json={"email": "official@example.com", "password": "safe-password-123"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_official_can_review_approve_and_audit_application(client: TestClient) -> None:
    citizen_token, property_id = create_citizen_and_submission(client)
    official_token = create_official_and_login(client)

    queue = client.get("/api/v1/government/applications", headers=headers(official_token))
    assert queue.status_code == 200
    application = queue.json()[0]
    assert application["documents"] == []
    assert application["owner_email"] == "asha@example.com"

    decision = client.post(
        f"/api/v1/government/applications/{application['id']}/decision",
        headers=headers(official_token),
        json={"decision": "approved", "remark": "Property details are complete."},
    )
    assert decision.status_code == 200
    assert decision.json()["status"] == "approved"

    citizen_properties = client.get("/api/v1/properties", headers=headers(citizen_token))
    assert citizen_properties.json()[0]["id"] == property_id
    assert citizen_properties.json()[0]["application_status"] == "approved"
    assert citizen_properties.json()[0]["decision_remark"] == "Property details are complete."

    audit_logs = client.get("/api/v1/government/audit-logs", headers=headers(official_token))
    assert audit_logs.status_code == 200
    assert audit_logs.json()[0]["action"] == "application_approved"
    assert audit_logs.json()[0]["details"]["property_id"] == property_id


def test_citizen_cannot_review_or_access_government_queue(client: TestClient) -> None:
    citizen_token, _ = create_citizen_and_submission(client)
    official_token = create_official_and_login(client)
    application_id = client.get("/api/v1/government/applications", headers=headers(official_token)).json()[0]["id"]

    assert client.get("/api/v1/government/applications", headers=headers(citizen_token)).status_code == 403
    assert client.post(
        f"/api/v1/government/applications/{application_id}/decision",
        headers=headers(citizen_token),
        json={"decision": "approved", "remark": "I cannot approve my own application."},
    ).status_code == 403


def test_official_can_reject_once_and_remark_is_required(client: TestClient) -> None:
    _, _ = create_citizen_and_submission(client)
    official_token = create_official_and_login(client)
    application_id = client.get("/api/v1/government/applications", headers=headers(official_token)).json()[0]["id"]

    assert client.post(
        f"/api/v1/government/applications/{application_id}/decision",
        headers=headers(official_token),
        json={"decision": "rejected", "remark": "no"},
    ).status_code == 422
    assert client.post(
        f"/api/v1/government/applications/{application_id}/decision",
        headers=headers(official_token),
        json={"decision": "rejected", "remark": "Address evidence requires clarification."},
    ).status_code == 200
    assert client.post(
        f"/api/v1/government/applications/{application_id}/decision",
        headers=headers(official_token),
        json={"decision": "approved", "remark": "A second decision is not permitted."},
    ).status_code == 409
