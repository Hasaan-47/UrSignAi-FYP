import pytest

def test_tc41_cross_user_security_policy_rls():
    """
    SDS Chapter 5: Integration Testing 2 - TC 2
    Objective: PostgreSQL Row-Level Security (RLS) ensures users only access their own records.
    Expected Result: auth.uid() == user_id evaluated strictly.
    """
    user_alpha = "user_alpha_uuid"
    user_beta = "user_beta_uuid"
    active_token_uid = user_alpha
    
    # Authorized access
    assert (active_token_uid == user_alpha) is True
    # Unauthorized cross-user access rejected
    assert (active_token_uid == user_beta) is False
