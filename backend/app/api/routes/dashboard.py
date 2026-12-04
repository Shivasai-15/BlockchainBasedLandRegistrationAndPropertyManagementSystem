from datetime import UTC, datetime

from fastapi import APIRouter, Depends

from app.api.dependencies import require_role
from app.models import User, UserRole
from app.schemas import DashboardResponse

router = APIRouter(prefix="/dashboard", tags=["dashboards"])


@router.get("/citizen", response_model=DashboardResponse)
def citizen_dashboard(user: User = Depends(require_role(UserRole.CITIZEN))) -> DashboardResponse:
    return DashboardResponse(role=user.role, full_name=user.full_name, generated_at=datetime.now(UTC))


@router.get("/government", response_model=DashboardResponse)
def government_dashboard(user: User = Depends(require_role(UserRole.GOVERNMENT))) -> DashboardResponse:
    return DashboardResponse(role=user.role, full_name=user.full_name, generated_at=datetime.now(UTC))
