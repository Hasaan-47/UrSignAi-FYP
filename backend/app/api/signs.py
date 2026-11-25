import re
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from app.core.supabase_client import supabase  # anon client — RLS-safe reads

router = APIRouter(prefix="/signs", tags=["signs"])


def _clean_query(q: str) -> str:
    """PostgREST or-filter ke special characters hata deta hai."""
    return re.sub(r'[,()%*\\"]', " ", q).strip()


@router.get("/")
def get_all_signs(
    limit: int = 300,
    offset: int = 0,
    category: Optional[str] = Query(None),
):
    query = supabase.table("signs").select("*")
    if category:
        query = query.eq("category", category)
    response = query.order("word").range(offset, offset + limit - 1).execute()
    return response.data


@router.get("/categories")
def get_categories():
    response = supabase.table("signs").select("category").execute()
    categories = sorted({row["category"] for row in response.data if row["category"]})
    return categories


@router.get("/search")
def search_signs(q: str = Query(..., min_length=1)):
    term = _clean_query(q)
    if not term:
        return []
    pattern = f"%{term}%"
    response = (
        supabase.table("signs")
        .select("*")
        .or_(
            f'word.ilike."{pattern}",'
            f'display_name.ilike."{pattern}",'
            f'urdu_word.ilike."{pattern}",'
            f'transliteration.ilike."{pattern}"'
        )
        .order("word")
        .execute()
    )
    return response.data


@router.get("/{sign_id}")
def get_sign_by_id(sign_id: str):
    response = supabase.table("signs").select("*").eq("id", sign_id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Sign not found")
    return response.data[0]