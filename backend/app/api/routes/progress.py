"""
Progress routes — update learning progress and streak after a practice session,
and read the current streak for the Home screen.
"""
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.core.supabase_client import supabase_admin

router = APIRouter(prefix="/progress", tags=["progress"])


class ProgressUpdateRequest(BaseModel):
    signs_learned_increment: int = 0
    practice_session_completed: bool = True


@router.post("/update")
def update_progress(payload: ProgressUpdateRequest, current_user=Depends(get_current_user)):
    progress_res = (
        supabase_admin.table("user_progress")
        .select("*")
        .eq("user_id", current_user.id)
        .single()
        .execute()
    )

    if not progress_res.data:
        raise HTTPException(status_code=404, detail="Progress record not found")

    progress = progress_res.data
    today = date.today()
    last_activity = progress.get("last_activity_date")

    current_streak = progress["current_streak"]
    longest_streak = progress["longest_streak"]

    if last_activity is None:
        current_streak = 1
    else:
        last_activity_date = date.fromisoformat(last_activity)
        gap = (today - last_activity_date).days

        if gap == 0:
            pass
        elif gap == 1:
            current_streak += 1
        else:
            current_streak = 1

    longest_streak = max(longest_streak, current_streak)

    updated_fields = {
        "total_signs_learned": progress["total_signs_learned"] + payload.signs_learned_increment,
        "total_practice_sessions": progress["total_practice_sessions"] + (1 if payload.practice_session_completed else 0),
        "last_activity_date": today.isoformat(),
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    update_res = (
        supabase_admin.table("user_progress")
        .update(updated_fields)
        .eq("user_id", current_user.id)
        .execute()
    )

    return {"message": "Progress updated", "progress": update_res.data[0]}


@router.get("/me")
def get_my_progress(current_user=Depends(get_current_user)):
    rows = (
        supabase_admin.table("user_progress")
        .select("*")
        .eq("user_id", current_user.id)
        .limit(1)
        .execute()
        .data or []
    )
    if not rows:
        return {
            "current_streak": 0,
            "longest_streak": 0,
            "total_practice_sessions": 0,
            "last_activity_date": None,
        }

    p = rows[0]
    streak = p.get("current_streak") or 0
    last = p.get("last_activity_date")
    if last:
        gap = (date.today() - date.fromisoformat(str(last)[:10])).days
        if gap > 1:
            streak = 0  # streak toot chuki hai, purana number mat dikhao

    return {
        "current_streak": streak,
        "longest_streak": p.get("longest_streak") or 0,
        "total_practice_sessions": p.get("total_practice_sessions") or 0,
        "last_activity_date": last,
    }