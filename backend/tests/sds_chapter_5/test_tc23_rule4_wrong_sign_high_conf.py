import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc23_rule4_wrong_sign_high_conf():
    """
    SDS Chapter 5: Business Rule 1 - TC 5
    Objective: Confident wrong sign (0.95) must strictly evaluate to RED and flagged weak.
    """
    band, pts, interval, weak = eval_gesture_rule(True, "hello", "water", 0.95)
    assert band == "RED"
    assert pts == 0
    assert weak is True
