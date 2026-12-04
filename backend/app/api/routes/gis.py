import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, literal, select, text
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import get_current_user, require_role
from app.db import get_db
from app.models import ApplicationStatus, Property, User, UserRole
from app.schemas import BoundaryUpdate, PropertyMapResponse
from app.services.gis import utm_srid_for_polygon

router = APIRouter(prefix="/gis", tags=["property maps"])
MINIMUM_OVERLAP_AREA_SQUARE_METERS = 0.01


@router.get("/properties", response_model=list[PropertyMapResponse])
def list_map_properties(
    current_user: User = Depends(get_current_user), database: Session = Depends(get_db)
) -> list[PropertyMapResponse]:
    boundary_geojson = (
        func.ST_AsGeoJSON(Property.boundary)
        if database.bind is not None and database.bind.dialect.name == "postgresql"
        else literal(None)
    )
    statement = (
        select(Property, boundary_geojson)
        .options(joinedload(Property.application), joinedload(Property.owner))
        .order_by(Property.created_at.desc())
    )
    if current_user.role == UserRole.CITIZEN:
        statement = statement.where(Property.owner_id == current_user.id)

    rows = database.execute(statement).unique().all()
    return [
        PropertyMapResponse(
            id=property_record.id,
            title=property_record.title,
            property_type=property_record.property_type,
            address=property_record.address,
            area_sq_meters=float(property_record.area_sq_meters),
            application_status=property_record.application.status,
            boundary=json.loads(geojson) if geojson else None,
            owner_name=(
                property_record.owner.full_name if current_user.role == UserRole.GOVERNMENT else None
            ),
        )
        for property_record, geojson in rows
    ]


@router.put(
    "/properties/{property_id}/boundary",
    response_model=PropertyMapResponse,
    status_code=status.HTTP_200_OK,
)
def save_property_boundary(
    property_id: UUID,
    payload: BoundaryUpdate,
    citizen: User = Depends(require_role(UserRole.CITIZEN)),
    database: Session = Depends(get_db),
) -> PropertyMapResponse:
    property_record = database.scalar(
        select(Property)
        .options(joinedload(Property.application), joinedload(Property.owner))
        .where(Property.id == property_id, Property.owner_id == citizen.id)
    )
    if property_record is None:
        raise HTTPException(status_code=404, detail="Property not found")
    if property_record.application.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=409, detail="Only draft properties can update their boundary")
    if database.bind is None or database.bind.dialect.name != "postgresql":
        raise HTTPException(status_code=503, detail="Boundary storage requires a PostGIS database")

    geojson = payload.model_dump_json()
    validity = database.execute(
        text(
            """
            SELECT ST_IsValid(candidate.geom), ST_IsValidReason(candidate.geom)
            FROM (
                SELECT ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326) AS geom
            ) AS candidate
            """
        ),
        {"geojson": geojson},
    ).one()
    if not validity[0]:
        raise HTTPException(status_code=422, detail=f"Invalid property boundary: {validity[1]}")

    projected_srid = utm_srid_for_polygon(payload.coordinates)
    overlaps = database.execute(
        text(
            """
            SELECT existing.id, existing.title,
                   ST_Area(ST_Intersection(
                       ST_Transform(existing.boundary, :projected_srid),
                       ST_Transform(candidate.geom, :projected_srid)
                   )) AS overlap_area
            FROM properties AS existing
            CROSS JOIN (
                SELECT ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326) AS geom
            ) AS candidate
            WHERE existing.boundary IS NOT NULL
              AND existing.id != :property_id
              AND existing.boundary && candidate.geom
              AND ST_Intersects(existing.boundary, candidate.geom)
              AND ST_Area(ST_Intersection(
                  ST_Transform(existing.boundary, :projected_srid),
                  ST_Transform(candidate.geom, :projected_srid)
              )) > :minimum_area
            """
        ),
        {
            "geojson": geojson,
            "projected_srid": projected_srid,
            "property_id": property_id,
            "minimum_area": MINIMUM_OVERLAP_AREA_SQUARE_METERS,
        },
    ).all()
    if overlaps:
        details = "; ".join(
            f"{title} ({area:.2f} m² overlap)" for _, title, area in overlaps
        )
        raise HTTPException(
            status_code=409,
            detail=f"Boundary overlaps an existing property by area: {details}",
        )

    database.execute(
        text(
            """
            UPDATE properties
            SET boundary = ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326),
                updated_at = now()
            WHERE id = :property_id
            """
        ),
        {"geojson": geojson, "property_id": property_id},
    )
    database.commit()
    return PropertyMapResponse(
        id=property_record.id,
        title=property_record.title,
        property_type=property_record.property_type,
        address=property_record.address,
        area_sq_meters=float(property_record.area_sq_meters),
        application_status=property_record.application.status,
        boundary=payload.model_dump(),
        owner_name=None,
    )
