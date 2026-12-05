"""
Admin user management routes (/api/admin/users/*) — protected by require_admin.
"""
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.api.deps import require_admin
from app.models.admin_users import (
    AdminUserListOut,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.services import admin_user_service as svc

router = APIRouter(prefix="/api/admin/users", tags=["Admin - Users"])


@router.get("", response_model=AdminUserListOut)
def list_users(
    search: Optional[str] = Query(None, max_length=100),
    role: Optional[str] = Query(None, pattern="^(student|admin)$"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    admin: dict = Depends(require_admin),
):
    return svc.list_users(search, role, limit, offset)


@router.get("/{user_id}")
def get_user(user_id: str, admin: dict = Depends(require_admin)):
    return svc.get_user(user_id)


@router.patch("/{user_id}/status")
def update_status(
    user_id: str,
    body: UserStatusUpdate,
    admin: dict = Depends(require_admin),
):
    return svc.set_active(user_id, body.is_active, admin["id"])


@router.patch("/{user_id}/role")
def update_role(
    user_id: str,
    body: UserRoleUpdate,
    admin: dict = Depends(require_admin),
):
    return svc.set_role(user_id, body.role, admin["id"])
