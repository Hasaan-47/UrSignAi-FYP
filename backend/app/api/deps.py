"""
Shared API dependencies: auth (JWT verification via Supabase) + role checks.
"""
from fastapi import Depends, Header, HTTPException

from app.core.supabase_client import supabase, supabase_admin


def get_current_user(authorization: str = Header(...)):
    """
    Expects header: Authorization: Bearer <access_token>
    Verifies the token with Supabase and returns the user object.
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")

    token = authorization.replace("Bearer ", "")

    try:
        user_response = supabase.auth.get_user(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if user_response.user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    # Block deactivated users even if their existing JWT has not expired yet
    try:
        prof = (
            supabase_admin.table("profiles")
            .select("is_active")
            .eq("id", user_response.user.id)
            .limit(1)
            .execute()
            .data
        )
        if prof and prof[0].get("is_active") is False:
            raise HTTPException(status_code=403, detail="Account is deactivated")
    except HTTPException:
        raise
    except Exception:
        pass

    return user_response.user


def require_admin(user=Depends(get_current_user)):
    """
    Allows the request only if the logged-in user is an active admin.
    The role is read from the database (service-role client), never from
    anything the phone sends. Student -> 403.
    """
    try:
        result = (
            supabase_admin.table("profiles")
            .select("id, role, is_active")
            .eq("id", user.id)
            .limit(1)
            .execute()
        )
    except Exception:
        raise HTTPException(status_code=500, detail="Could not verify role")

    rows = result.data or []
    if not rows:
        raise HTTPException(status_code=403, detail="Profile not found")

    profile = rows[0]

    if not profile.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is deactivated")

    if profile.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

    return profile