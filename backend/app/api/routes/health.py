from fastapi import APIRouter

router = APIRouter(tags=["system"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Report that the API process is available."""
    return {"status": "ok", "service": "land-registry-api"}
