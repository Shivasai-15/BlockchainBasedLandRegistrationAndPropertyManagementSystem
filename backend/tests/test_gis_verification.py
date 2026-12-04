import os
from datetime import UTC, datetime
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app.core.security import hash_password
from app.db import SessionLocal
from app.models import (
    BlockchainTransaction,
    BlockchainTransactionStatus,
    BlockchainTransactionType,
    Property,
    User,
    UserRole,
)
from app.services.gis import utm_srid_for_polygon


def register_citizen(client: TestClient, email: str) -> tuple[str, str]:
    response = client.post(
        "/api/v1/auth/citizen/register",
        json={"full_name": "Map Citizen", "email": email, "password": "safe-password-123"},
    )
    assert response.status_code == 201
    return response.json()["access_token"], response.json()["user"]["id"]


def create_property(client: TestClient, token: str, title: str) -> dict[str, object]:
    response = client.post(
        "/api/v1/properties",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": title,
            "property_type": "Residential plot",
            "address": "12 Green Acres Road, Pune, Maharashtra",
            "area_sq_meters": 325.5,
            "description": "A private owner description.",
        },
    )
    assert response.status_code == 201
    return response.json()


def create_official(client: TestClient) -> str:
    with SessionLocal() as database:
        database.add(
            User(
                full_name="Map Officer",
                email="map-official@example.com",
                password_hash=hash_password("safe-password-123"),
                role=UserRole.GOVERNMENT,
            )
        )
        database.commit()
    response = client.post(
        "/api/v1/auth/government/login",
        json={"email": "map-official@example.com", "password": "safe-password-123"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_citizen_map_is_owner_scoped_and_official_map_is_inventory(client: TestClient) -> None:
    first_token, _ = register_citizen(client, "map-owner@example.com")
    second_token, _ = register_citizen(client, "map-other@example.com")
    first = create_property(client, first_token, "Owner One Parcel")
    second = create_property(client, second_token, "Owner Two Parcel")

    own_map = client.get(
        "/api/v1/gis/properties", headers={"Authorization": f"Bearer {first_token}"}
    )
    assert own_map.status_code == 200
    assert [item["id"] for item in own_map.json()] == [first["id"]]
    assert own_map.json()[0]["boundary"] is None

    official_token = create_official(client)
    inventory = client.get(
        "/api/v1/gis/properties", headers={"Authorization": f"Bearer {official_token}"}
    )
    assert inventory.status_code == 200
    assert {item["id"] for item in inventory.json()} == {first["id"], second["id"]}
    assert all(item["owner_name"] == "Map Citizen" for item in inventory.json())
    assert client.get("/api/v1/gis/properties").status_code == 401


def test_boundary_validation_and_property_ownership(client: TestClient) -> None:
    owner_token, _ = register_citizen(client, "boundary-owner@example.com")
    other_token, _ = register_citizen(client, "boundary-other@example.com")
    property_record = create_property(client, owner_token, "Boundary Parcel")
    boundary_url = f"/api/v1/gis/properties/{property_record['id']}/boundary"
    headers = {"Authorization": f"Bearer {owner_token}"}
    valid_ring = [[73.85, 18.52], [73.86, 18.52], [73.86, 18.53], [73.85, 18.52]]

    malformed = client.put(
        boundary_url,
        headers=headers,
        json={"type": "Polygon", "coordinates": [[[73.85, 18.52], [73.86, 18.52], [73.86, 18.53]]]},
    )
    assert malformed.status_code == 422

    forbidden = client.put(
        boundary_url,
        headers={"Authorization": f"Bearer {other_token}"},
        json={"type": "Polygon", "coordinates": [valid_ring]},
    )
    assert forbidden.status_code == 404

    assert client.put(
        boundary_url,
        headers=headers,
        json={"type": "Polygon", "coordinates": [valid_ring]},
    ).status_code == 503
    assert client.post(
        f"/api/v1/properties/{property_record['id']}/registration", headers=headers
    ).status_code == 200
    locked = client.put(
        boundary_url,
        headers=headers,
        json={"type": "Polygon", "coordinates": [valid_ring]},
    )
    assert locked.status_code == 409


def test_public_verification_and_qr_expose_only_public_information(client: TestClient) -> None:
    citizen_token, citizen_id = register_citizen(client, "qr-owner@example.com")
    first = create_property(client, citizen_token, "Public Parcel")
    second = create_property(client, citizen_token, "Another Public Parcel")
    assert first["verification_token"] != second["verification_token"]

    with SessionLocal() as database:
        property_record = database.get(Property, UUID(first["id"]))
        assert property_record is not None
        database.add(
            BlockchainTransaction(
                property_id=property_record.id,
                application_id=property_record.application.id,
                initiated_by_id=UUID(citizen_id),
                transaction_type=BlockchainTransactionType.REGISTRATION,
                status=BlockchainTransactionStatus.CONFIRMED,
                transaction_hash="0x" + "1" * 64,
                block_number=123,
                signer_address="0x" + "2" * 40,
                contract_address="0x" + "3" * 40,
                document_hash="4" * 64,
                confirmed_at=datetime.now(UTC),
            )
        )
        database.commit()

    token = str(first["verification_token"])
    public = client.get(f"/api/v1/verification/{token}")
    assert public.status_code == 200
    payload = public.json()
    assert payload["property_title"] == "Public Parcel"
    assert payload["blockchain_status"] == "confirmed"
    assert payload["blockchain_transaction_hash"] == "0x" + "1" * 64
    assert "address" not in payload
    assert "owner_name" not in payload
    assert "owner_email" not in payload
    assert "documents" not in payload
    assert "document_hash" not in payload

    qr = client.get(f"/api/v1/verification/{token}/qr")
    assert qr.status_code == 200
    assert qr.headers["content-type"] == "image/png"
    assert qr.content.startswith(b"\x89PNG\r\n\x1a\n")
    assert client.get("/api/v1/verification/invalid-token").status_code == 404


def test_utm_zone_uses_polygon_location_and_hemisphere() -> None:
    northern_india = [[[73.85, 18.52], [73.86, 18.52], [73.86, 18.53], [73.85, 18.52]]]
    southern_africa = [[[27.0, -25.0], [27.1, -25.0], [27.1, -24.9], [27.0, -25.0]]]

    assert utm_srid_for_polygon(northern_india) == 32643
    assert utm_srid_for_polygon(southern_africa) == 32735


@pytest.mark.skipif(not os.getenv("GIS_TEST_DATABASE_URL"), reason="Set GIS_TEST_DATABASE_URL for PostGIS tests")
def test_postgis_projected_overlap_area_distinguishes_shared_edge_from_overlap() -> None:
    engine = create_engine(os.environ["GIS_TEST_DATABASE_URL"])
    try:
        with engine.connect() as connection:
            results = connection.execute(
                text(
                    """
                    SELECT
                      ST_Area(ST_Intersection(
                        ST_Transform(ST_GeomFromText(:first, 4326), 32643),
                        ST_Transform(ST_GeomFromText(:adjacent, 4326), 32643)
                      )),
                      ST_Area(ST_Intersection(
                        ST_Transform(ST_GeomFromText(:first, 4326), 32643),
                        ST_Transform(ST_GeomFromText(:overlapping, 4326), 32643)
                      ))
                    """
                ),
                {
                    "first": "POLYGON((73.85 18.52,73.86 18.52,73.86 18.53,73.85 18.53,73.85 18.52))",
                    "adjacent": "POLYGON((73.86 18.52,73.87 18.52,73.87 18.53,73.86 18.53,73.86 18.52))",
                    "overlapping": "POLYGON((73.855 18.52,73.865 18.52,73.865 18.53,73.855 18.53,73.855 18.52))",
                },
            ).one()
        assert results[0] <= 0.01
        assert results[1] > 0.01
    finally:
        engine.dispose()
