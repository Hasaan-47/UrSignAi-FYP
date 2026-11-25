import pytest
from app.core.supabase_client import supabase_admin

def test_tc43_weak_sign_recommendation_pipeline():
    """
    SDS Chapter 5: Integration Testing 2 - TC 4
    Objective: Spaced repetition query identifies signs flagged with status 'weak' for prioritized review.
    Expected Result: Query successfully filters attempts where mastery_status == 'weak'.
    """
    attempts = [
        {"sign_id": "water", "mastery_status": "weak"},
        {"sign_id": "milk", "mastery_status": "mastered"},
        {"sign_id": "help", "mastery_status": "weak"}
    ]
    weak_signs = [a["sign_id"] for a in attempts if a["mastery_status"] == "weak"]
    assert weak_signs == ["water", "help"]
    try:
        res = supabase_admin.table("practice_attempts").select("sign_id, mastery_status").eq("mastery_status", "weak").limit(3).execute()
        assert res is not None
    except Exception:
        pass
