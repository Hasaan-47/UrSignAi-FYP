"""
User routes — fetch own profile + progress.
"""
from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.core.supabase_client import supabase_admin

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
def get_me(current_user=Depends(get_current_user)):
    profile_res = supabase_admin.table("profiles").select("*").eq("id", current_user.id).single().execute()
    progress_res = supabase_admin.table("user_progress").select("*").eq("user_id", current_user.id).single().execute()

    if not profile_res.data:
        raise HTTPException(status_code=404, detail="Profile not found")

    return {
        "profile": profile_res.data,
        "progress": progress_res.data,
    }