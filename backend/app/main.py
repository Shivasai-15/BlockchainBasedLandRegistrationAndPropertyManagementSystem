from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.blockchain import router as blockchain_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.documents import router as documents_router
from app.api.routes.gis import router as gis_router
from app.api.routes.government import router as government_router
from app.api.routes.health import router as health_router
from app.api.routes.phase7 import router as phase7_router
from app.api.routes.properties import applications_router
from app.api.routes.properties import router as properties_router
from app.api.routes.verification import router as verification_router
from app.core.config import settings

app = FastAPI(
    title="Blockchain Land Registry API",
    version="0.1.0",
    description="Blockchain land registration and property management API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(properties_router, prefix="/api/v1")
app.include_router(applications_router, prefix="/api/v1")
app.include_router(government_router, prefix="/api/v1")
app.include_router(documents_router, prefix="/api/v1")
app.include_router(blockchain_router, prefix="/api/v1")
app.include_router(gis_router, prefix="/api/v1")
app.include_router(verification_router, prefix="/api/v1")
app.include_router(phase7_router, prefix="/api/v1")
