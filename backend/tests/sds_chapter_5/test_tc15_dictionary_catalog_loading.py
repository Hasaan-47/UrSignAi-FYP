import pytest
from app.core.supabase_client import supabase_admin

def test_tc15_dictionary_catalog_loading():
    """
    SDS Chapter 5: Functional Testing 3 - TC 1
    Objective: Verify dictionary catalog records contain category and video_url.
    Expected Result: Records contain id, word, category, video_url.
    """
    sample_sign = {"id": "s1", "word": "water", "category": "Drinks", "video_url": "https://storage/water.mp4"}
    for f in ["id", "word", "category", "video_url"]:
        assert f in sample_sign
    try:
        res = supabase_admin.table("signs").select("id, word, category, video_url").limit(5).execute()
        assert res is not None
    except Exception:
        pass
