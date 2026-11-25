import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc22_rule4_red_wrong_sign():
    """
    SDS Chapter 5: Business Rule 1 - TC 4
    Objective: Match=False (hello vs water), Conf=0.81 -> RED band, 0 XP, interval 1 Day, weak=True.
    """
    band, pts, interval, weak = eval_gesture_rule(True, "hello", "water", 0.81)
    assert band == "RED"
    assert pts == 0
    assert interval == "1 Day"
    assert weak is True
