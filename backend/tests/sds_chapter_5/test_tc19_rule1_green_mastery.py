import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc19_rule1_green_mastery():
    """
    SDS Chapter 5: Business Rule 1 - TC 1
    Objective: Match=True, Conf=0.94 -> GREEN band, +10 XP, interval 4 Days, weak=False.
    """
    band, pts, interval, weak = eval_gesture_rule(True, "water", "water", 0.94)
    assert band == "GREEN"
    assert pts == 10
    assert interval == "4 Days"
    assert weak is False
