"""
Pydantic request/response models for admin user management (/api/admin/users/*).
"""
from typing import Literal, Optional

from pydantic import BaseModel


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserRoleUpdate(BaseModel):
    role: Literal["student", "admin"]


class AdminUserOut(BaseModel):
    id: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: str
    is_active: bool
    created_at: Optional[str] = None
    attempts_count: int = 0      # total practice attempts
    signs_practiced: int = 0     # distinct signs practiced


class AdminUserListOut(BaseModel):
    total: int
    limit: int
    offset: int
    users: list[AdminUserOut]
