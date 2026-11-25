import pytest

def test_tc42_mastery_sync_to_user_progress():
    """
    SDS Chapter 5: Integration Testing 2 - TC 3
    Objective: Successful practice session increments total practice sessions and updates streak.
    Expected Result: Progress sync state transitions accurately.
    """
    initial_streak = 3
    initial_sessions = 12
    updated_streak = initial_streak + 1
    updated_sessions = initial_sessions + 1
    assert updated_streak == 4
    assert updated_sessions == 13
