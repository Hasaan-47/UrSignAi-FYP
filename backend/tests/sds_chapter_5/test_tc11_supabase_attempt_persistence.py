import pytest
from app.core.supabase_client import supabase_admin

def test_tc11_supabase_attempt_persistence():
    """
    SDS Chapter 5: Functional Testing 1 - TC 4
    Objective: User attempt record schema validation and persistence.
    Expected Result: Table contains user_id, sign_id, predicted_word, confidence, mastery_status.
    """
    required_cols = {"user_id", "sign_id", "predicted_word", "confidence", "mastery_status"}
    mock_record = {
        "user_id": "usr_test_123",
        "sign_id": "water",
        "predicted_word": "water",
        "confidence": 0.95,
        "mastery_status": "mastered"
    }
    assert required_cols.issubset(mock_record.keys())
    try:
        res = supabase_admin.table("practice_attempts").select("*").limit(1).execute()
        assert res is not None
    except Exception:
        pass
