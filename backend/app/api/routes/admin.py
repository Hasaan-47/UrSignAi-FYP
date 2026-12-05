"""
Admin API routes — protected by require_admin (DB role check on every request).
"""
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.api.deps import require_admin
from app.models.admin import AdminSignOut, AdminSignUpdate, AdminStats
from app.services.admin_service import (
    create_admin_sign,
    delete_admin_sign,
    get_admin_stats,
    list_admin_signs,
    toggle_admin_sign,
    update_admin_sign,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/ping")
def admin_ping(admin=Depends(require_admin)):
    return {"status": "ok", "admin_id": admin["id"], "role": admin["role"]}


@router.get("/stats", response_model=AdminStats)
def admin_stats(_admin=Depends(require_admin)):
    return get_admin_stats()


# ─────────────────────────── Sign Management (A3) ────────────────────────────

@router.get("/signs", response_model=list[AdminSignOut])
def admin_list_signs(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=300),
    offset: int = Query(0, ge=0),
    _admin=Depends(require_admin),
):
    return list_admin_signs(search=search, category=category, limit=limit, offset=offset)


@router.post("/signs", response_model=AdminSignOut, status_code=201)
def admin_create_sign(
    word: str = Form(...),
    display_name: str = Form(...),
    category: str = Form(...),
    urdu_word: Optional[str] = Form(None),
    transliteration: Optional[str] = Form(None),
    variant: int = Form(1),
    is_learning_eligible: bool = Form(True),
    video: UploadFile = File(...),
    _admin=Depends(require_admin),
):
    return create_admin_sign(
        word=word,
        display_name=display_name,
        category=category,
        urdu_word=urdu_word,
        transliteration=transliteration,
        variant=variant,
        is_learning_eligible=is_learning_eligible,
        video=video,
    )


@router.patch("/signs/{sign_id}", response_model=AdminSignOut)
def admin_update_sign(
    sign_id: str,
    body: AdminSignUpdate,
    _admin=Depends(require_admin),
):
    return update_admin_sign(sign_id, body.model_dump(exclude_unset=True))


@router.patch("/signs/{sign_id}/toggle", response_model=AdminSignOut)
def admin_toggle_sign(sign_id: str, _admin=Depends(require_admin)):
    return toggle_admin_sign(sign_id)


@router.delete("/signs/{sign_id}")
def admin_delete_sign(sign_id: str, _admin=Depends(require_admin)):
    return delete_admin_sign(sign_id)
