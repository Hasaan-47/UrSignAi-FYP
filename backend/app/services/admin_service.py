"""
Admin dashboard business logic (service-role queries for stats & sign management).
"""
import re
import uuid
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import HTTPException, UploadFile

from app.core.supabase_client import supabase_admin

TOP_FAILED_LIMIT = 5
SIGN_BUCKET = "sign-videos"
MAX_VIDEO_BYTES = 25 * 1024 * 1024  # 25 MB
ALLOWED_EXT = {"mp4", "mov", "webm", "m4v"}


def _count(table: str, **filters) -> int:
    """Row count using the service-role client (bypasses RLS)."""
    query = supabase_admin.table(table).select("id", count="exact")
    for column, value in filters.items():
        query = query.eq(column, value)
    return query.execute().count or 0


def _sign_label(sign_row: dict) -> str:
    """Pick a readable name for a sign."""
    for key in ("display_name", "urdu_word", "word", "transliteration", "name", "title"):
        value = sign_row.get(key)
        if value:
            return str(value)
    return str(sign_row.get("id"))


def _most_failed_signs(attempts: list[dict]) -> list[dict]:
    totals: Counter = Counter()
    failures: Counter = Counter()

    for row in attempts:
        sign_id = row.get("sign_id")
        if not sign_id:
            continue
        totals[sign_id] += 1
        if row.get("is_correct") is False:
            failures[sign_id] += 1

    if not failures:
        return []

    top = failures.most_common(TOP_FAILED_LIMIT)
    top_ids = [sign_id for sign_id, _ in top]

    sign_rows = (
        supabase_admin.table("signs")
        .select("*")
        .in_("id", top_ids)
        .execute()
        .data
        or []
    )
    labels = {r["id"]: _sign_label(r) for r in sign_rows}

    result = []
    for sign_id, failed in top:
        total = totals[sign_id]
        result.append(
            {
                "sign_id": str(sign_id),
                "label": labels.get(sign_id, str(sign_id)),
                "failed_attempts": failed,
                "total_attempts": total,
                "failure_rate_percent": round(failed * 100 / total, 1),
            }
        )
    return result


def get_admin_stats() -> dict:
    """Aggregate user, sign, and learning activity metrics for the admin dashboard."""
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()

    # ---------- Users ----------
    total_users = _count("profiles")
    students = _count("profiles", role="student")
    admins = _count("profiles", role="admin")
    active = _count("profiles", is_active=True)
    new_users = (
        supabase_admin.table("profiles")
        .select("id", count="exact")
        .gte("created_at", week_ago)
        .execute()
        .count
        or 0
    )

    # ---------- Signs ----------
    sign_rows = (
        supabase_admin.table("signs")
        .select("category, is_learning_eligible, is_verified_tested")
        .execute()
        .data
        or []
    )
    by_category = Counter((r.get("category") or "Uncategorized") for r in sign_rows)

    # ---------- Learning ----------
    total_levels = _count("learning_levels")

    attempts = (
        supabase_admin.table("practice_attempts")
        .select("user_id, sign_id, is_correct, created_at")
        .limit(10000)
        .execute()
        .data
        or []
    )
    recent = [a for a in attempts if a.get("created_at") and a["created_at"] >= week_ago]
    active_learners = len({a["user_id"] for a in recent if a.get("user_id")})

    return {
        "users": {
            "total": total_users,
            "students": students,
            "admins": admins,
            "active": active,
            "inactive": total_users - active,
            "new_last_7_days": new_users,
        },
        "signs": {
            "total": len(sign_rows),
            "learning_eligible": sum(1 for r in sign_rows if r.get("is_learning_eligible")),
            "verified_tested": sum(1 for r in sign_rows if r.get("is_verified_tested")),
            "by_category": dict(by_category),
        },
        "learning": {
            "total_levels": total_levels,
            "total_attempts": len(attempts),
            "attempts_last_7_days": len(recent),
            "active_learners_last_7_days": active_learners,
            "most_failed_signs": _most_failed_signs(attempts),
        },
        "generated_at": now.isoformat(),
    }


# ─────────────────────────── Sign Management (A3) ────────────────────────────

def _normalize_word(word: str) -> str:
    return re.sub(r"[\s\-]+", "_", word.strip().lower())


def _storage_slug(word: str) -> str:
    """Safe ASCII key for Supabase Storage (handles Urdu/special characters)."""
    return re.sub(r"[^a-z0-9_]+", "_", word).strip("_") or "sign"


def list_admin_signs(
    search: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
) -> list[dict]:
    query = supabase_admin.table("signs").select("*")
    if category:
        query = query.eq("category", category)
    if search:
        clean = re.sub(r'[,()%*\\"]', " ", search).strip()
        if clean:
            pat = f"%{clean}%"
            query = query.or_(
                f'word.ilike."{pat}",display_name.ilike."{pat}",'
                f'urdu_word.ilike."{pat}",transliteration.ilike."{pat}"'
            )
    return (
        query.order("word")
        .order("variant")
        .range(offset, offset + limit - 1)
        .execute()
        .data
        or []
    )


def create_admin_sign(
    word: str,
    display_name: str,
    category: str,
    urdu_word: Optional[str],
    transliteration: Optional[str],
    variant: int,
    is_learning_eligible: bool,
    video: UploadFile,
) -> dict:
    norm_word = _normalize_word(word)
    if not norm_word:
        raise HTTPException(status_code=400, detail="Valid word is required")

    existing = (
        supabase_admin.table("signs")
        .select("id")
        .eq("word", norm_word)
        .eq("variant", variant)
        .limit(1)
        .execute()
        .data
        or []
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Sign '{norm_word}' (variant {variant}) already exists",
        )

    if video.content_type and not video.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="Only video files are allowed")

    ext = "mp4"
    if video.filename and "." in video.filename:
        ext = video.filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(
            status_code=400,
            detail=f"Allowed video types: {', '.join(sorted(ALLOWED_EXT))}",
        )

    raw_bytes = video.file.read(MAX_VIDEO_BYTES + 1)
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty video file")
    if len(raw_bytes) > MAX_VIDEO_BYTES:
        raise HTTPException(status_code=413, detail="Video exceeds 25 MB limit")

    storage_path = f"{_storage_slug(norm_word)}_v{variant}_{uuid.uuid4().hex[:8]}.{ext}"

    try:
        supabase_admin.storage.from_(SIGN_BUCKET).upload(
            path=storage_path,
            file=raw_bytes,
            file_options={"content-type": video.content_type or "video/mp4"},
        )
    except Exception:
        raise HTTPException(status_code=502, detail="Video upload to storage failed")

    public_url = supabase_admin.storage.from_(SIGN_BUCKET).get_public_url(storage_path)

    row = {
        "word": norm_word,
        "display_name": display_name.strip(),
        "variant": variant,
        "video_url": public_url,
        "category": category.strip() if category else None,
        "urdu_word": urdu_word.strip() if urdu_word else None,
        "transliteration": transliteration.strip() if transliteration else None,
        "is_learning_eligible": is_learning_eligible,
        "is_verified_tested": False,
    }

    try:
        inserted = supabase_admin.table("signs").insert(row).execute().data or []
    except Exception:
        inserted = []
        insert_failed = True
    else:
        insert_failed = not inserted

    if insert_failed:
        # Rollback uploaded video so no orphan file remains in Storage
        try:
            supabase_admin.storage.from_(SIGN_BUCKET).remove([storage_path])
        except Exception:
            pass
        raise HTTPException(
            status_code=409,
            detail="Could not create sign (duplicate word+variant or DB error)",
        )
    return inserted[0]


def update_admin_sign(sign_id: str, payload: dict) -> dict:
    updates = dict(payload)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    res = supabase_admin.table("signs").update(updates).eq("id", sign_id).execute().data or []
    if not res:
        raise HTTPException(status_code=404, detail="Sign not found")
    return res[0]


def toggle_admin_sign(sign_id: str) -> dict:
    rows = (
        supabase_admin.table("signs")
        .select("id, is_learning_eligible")
        .eq("id", sign_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Sign not found")

    new_val = not bool(rows[0].get("is_learning_eligible"))
    updated = (
        supabase_admin.table("signs")
        .update({"is_learning_eligible": new_val})
        .eq("id", sign_id)
        .execute()
        .data
        or []
    )
    return updated[0]


def delete_admin_sign(sign_id: str) -> dict:
    rows = (
        supabase_admin.table("signs")
        .select("id, video_url")
        .eq("id", sign_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Sign not found")

    # Explicit check because practice_attempts.sign_id has ON DELETE CASCADE in Postgres
    used = (
        supabase_admin.table("practice_attempts")
        .select("id")
        .eq("sign_id", sign_id)
        .limit(1)
        .execute()
        .data
        or []
    )
    if used:
        raise HTTPException(
            status_code=409,
            detail="Sign is referenced by user progress/attempts. Disable it instead of deleting.",
        )

    try:
        supabase_admin.table("signs").delete().eq("id", sign_id).execute()
    except Exception:
        raise HTTPException(
            status_code=409,
            detail="Sign is referenced by other records. Disable it instead of deleting.",
        )

    # Best-effort cleanup of the video from Storage after DB row is deleted
    url = rows[0].get("video_url") or ""
    marker = f"/{SIGN_BUCKET}/"
    if marker in url:
        file_path = url.split(marker, 1)[1].split("?")[0]
        try:
            supabase_admin.storage.from_(SIGN_BUCKET).remove([file_path])
        except Exception:
            pass

    return {"deleted": True, "id": sign_id}
