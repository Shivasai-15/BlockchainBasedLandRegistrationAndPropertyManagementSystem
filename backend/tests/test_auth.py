from fastapi.testclient import TestClient


def register_citizen(client: TestClient) -> dict[str, object]:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={"full_name": "Asha Citizen", "email": "asha@example.com", "password": "safe-password-123"},
    )
    assert response.status_code == 201
    return response.json()


def authorization(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_citizen_registration_login_and_dashboard(client: TestClient) -> None:
    registration = register_citizen(client)
    assert registration["user"]["role"] == "citizen"

    login = client.post(
        "/api/v1/auth/citizen/login",
        json={"email": "asha@example.com", "password": "safe-password-123"},
    )
    assert login.status_code == 200
    dashboard = client.get(
        "/api/v1/dashboard/citizen", headers=authorization(login.json()["access_token"])
    )
    assert dashboard.status_code == 200
    assert dashboard.json()["role"] == "citizen"


def test_invalid_credentials_are_rejected(client: TestClient) -> None:
    register_citizen(client)
    response = client.post(
        "/api/v1/auth/citizen/login",
        json={"email": "asha@example.com", "password": "not-the-right-password"},
    )
    assert response.status_code == 401


def test_role_permissions_and_portal_specific_login(client: TestClient) -> None:
    citizen = register_citizen(client)
    wrong_portal = client.post(
        "/api/v1/auth/government/login",
        json={"email": "asha@example.com", "password": "safe-password-123"},
    )
    assert wrong_portal.status_code == 403
    forbidden_dashboard = client.get(
        "/api/v1/dashboard/government", headers=authorization(citizen["access_token"])
    )
    assert forbidden_dashboard.status_code == 403


def test_logout_revokes_the_token(client: TestClient) -> None:
    citizen = register_citizen(client)
    token = citizen["access_token"]
    logout = client.post("/api/v1/auth/logout", headers=authorization(token))
    assert logout.status_code == 200
    assert client.get("/api/v1/auth/me", headers=authorization(token)).status_code == 401
