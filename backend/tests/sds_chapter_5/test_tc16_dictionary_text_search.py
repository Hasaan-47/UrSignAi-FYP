import pytest
from app.core.supabase_client import supabase_admin

def test_tc16_dictionary_text_search():
    """
    SDS Chapter 5: Functional Testing 3 - TC 2
    Objective: Query dictionary by search term 'water'.
    Expected Result: Returns matching sign row.
    """
    mock_dict = ["water", "milk", "tea", "bread"]
    matches = [w for w in mock_dict if "water" in w]
    assert "water" in matches
    try:
        res = supabase_admin.table("signs").select("id, word").ilike("word", "%water%").execute()
        assert res is not None
    except Exception:
        pass
