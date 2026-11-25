import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc21_rule3_red_low_match():
    """
    SDS Chapter 5: Business Rule 1 - TC 3
    Objective: Match=True, Conf=0.42 -> RED band, 0 XP, interval 1 Day, weak=True.
    """
    band, pts, interval, weak = eval_gesture_rule(True, "thankyou", "thankyou", 0.42)
    assert band == "RED"
    assert pts == 0
    assert interval == "1 Day"
    assert weak is True
