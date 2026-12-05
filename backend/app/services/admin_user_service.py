"""
Admin user management business logic (paginated reads, role & status updates).
"""
from typing import Optional

from fastapi import HTTPException

from app.core.supabase_client import supabase_admin

PAGE = 1000  # Supabase returns max 1000 rows per request, so we page through


def _fetch_all(table: str, columns: str) -> list[dict]:
    rows: list[dict] = []
    start = 0
    while True:
        batch = (
            supabase_admin.table(table)
            .select(columns)
            .order("id")  # stable order so pages never skip/duplicate rows
            .range(start, start + PAGE - 1)
            .execute()
            .data
            or []
        )
        rows.extend(batch)
        if len(batch) < PAGE:
            break
        start += PAGE
    return rows


def _name(p: dict) -> Optional[str]:
    return p.get("full_name") or p.get("name") or p.get("display_name")


def _practice_stats() -> tuple[dict, dict]:
    """Attempts per user + DISTINCT signs practiced per user, from practice_attempts."""
    attempts: dict[str, int] = {}
    signs: dict[str, set] = {}
    for r in _fetch_all("practice_attempts", "id, user_id, sign_id"):
        uid = str(r["user_id"])
        attempts[uid] = attempts.get(uid, 0) + 1
        if r.get("sign_id") is not None:
            signs.setdefault(uid, set()).add(str(r["sign_id"]))
    return attempts, {u: len(s) for u, s in signs.items()}


def _to_out(p: dict, attempts: dict, signs: dict) -> dict:
    uid = str(p["id"])
    return {
        "id": uid,
        "email": p.get("email"),
        "full_name": _name(p),
        "role": str(p.get("role", "student")),
        "is_active": bool(p.get("is_active", True)),
        "created_at": str(p["created_at"]) if p.get("created_at") else None,
        "attempts_count": attempts.get(uid, 0),
        "signs_practiced": signs.get(uid, 0),
    }


def list_users(search: Optional[str], role: Optional[str], limit: int, offset: int) -> dict:
    rows = _fetch_all("profiles", "*")
    if role:
        rows = [r for r in rows if str(r.get("role")) == role]
    if search:
        s = search.strip().lower()
        rows = [
            r for r in rows
            if s in str(r.get("email") or "").lower() or s in (_name(r) or "").lower()
        ]

    rows.sort(key=lambda r: str(r.get("created_at") or ""), reverse=True)
    total = len(rows)
    page = rows[offset: offset + limit]

    attempts, signs = _practice_stats()
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "users": [_to_out(r, attempts, signs) for r in page],
    }


def _get_profile(user_id: str) -> dict:
    res = (
        supabase_admin.table("profiles")
        .select("*")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="User not found")
    return res.data[0]


def get_user(user_id: str) -> dict:
    p = _get_profile(user_id)
    attempts, signs = _practice_stats()
    return _to_out(p, attempts, signs)


def set_active(target_id: str, is_active: bool, admin_id: str) -> dict:
    if target_id == admin_id:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own account")
    _get_profile(target_id)

    supabase_admin.table("profiles").update({"is_active": is_active}).eq("id", target_id).execute()

    auth_banned = None
    try:
        supabase_admin.auth.admin.update_user_by_id(
            target_id, {"ban_duration": "none" if is_active else "876000h"}
        )
        auth_banned = not is_active
    except Exception:
        auth_banned = None  # profiles.is_active stays the source of truth

    out = get_user(target_id)
    out["auth_banned"] = auth_banned
    return out


def set_role(target_id: str, role: str, admin_id: str) -> dict:
    if target_id == admin_id:
        raise HTTPException(status_code=400, detail="You cannot change your own role")
    _get_profile(target_id)

    supabase_admin.table("profiles").update({"role": role}).eq("id", target_id).execute()
    return get_user(target_id)
