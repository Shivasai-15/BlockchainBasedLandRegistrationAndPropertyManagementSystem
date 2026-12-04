from fastapi.testclient import TestClient


def register_citizen(client: TestClient, email: str = "owner@example.com") -> str:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={"full_name": "Property Owner", "email": email, "password": "safe-password-123"},
    )
    assert response.status_code == 201
    return response.json()["access_token"]


def headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def valid_property() -> dict[str, object]:
    return {
        "title": "Green Acres Plot 12",
        "property_type": "Residential plot",
        "address": "12 Green Acres Road, Pune, Maharashtra",
        "area_sq_meters": 325.5,
        "description": "Corner plot near the community park.",
    }


def test_citizen_can_create_list_and_edit_a_draft_property(client: TestClient) -> None:
    token = register_citizen(client)
    created = client.post("/api/v1/properties", json=valid_property(), headers=headers(token))
    assert created.status_code == 201
    property_id = created.json()["id"]
    assert created.json()["application_status"] == "draft"

    listed = client.get("/api/v1/properties", headers=headers(token))
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [property_id]

    changed = valid_property() | {"title": "Green Acres Plot 12A", "area_sq_meters": 330}
    updated = client.put(f"/api/v1/properties/{property_id}", json=changed, headers=headers(token))
    assert updated.status_code == 200
    assert updated.json()["title"] == "Green Acres Plot 12A"


def test_property_validation_and_ownership_are_enforced(client: TestClient) -> None:
    owner_token = register_citizen(client)
    invalid = valid_property() | {"area_sq_meters": 0}
    assert client.post("/api/v1/properties", json=invalid, headers=headers(owner_token)).status_code == 422

    property_id = client.post("/api/v1/properties", json=valid_property(), headers=headers(owner_token)).json()["id"]
    other_token = register_citizen(client, "other@example.com")
    assert client.put(f"/api/v1/properties/{property_id}", json=valid_property(), headers=headers(other_token)).status_code == 404


def test_registration_submission_tracks_status_and_locks_edits(client: TestClient) -> None:
    token = register_citizen(client)
    property_id = client.post("/api/v1/properties", json=valid_property(), headers=headers(token)).json()["id"]

    submitted = client.post(f"/api/v1/properties/{property_id}/registration", headers=headers(token))
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "submitted"

    applications = client.get("/api/v1/registration-applications/mine", headers=headers(token))
    assert applications.status_code == 200
    assert applications.json()[0]["property_id"] == property_id
    assert applications.json()[0]["status"] == "submitted"
    assert client.post(f"/api/v1/properties/{property_id}/registration", headers=headers(token)).status_code == 409
    assert client.put(f"/api/v1/properties/{property_id}", json=valid_property(), headers=headers(token)).status_code == 409
