import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc20_rule2_amber_proficient():
    """
    SDS Chapter 5: Business Rule 1 - TC 2
    Objective: Match=True, Conf=0.72 -> AMBER band, +5 XP, interval 1 Day, weak=False.
    """
    band, pts, interval, weak = eval_gesture_rule(True, "help", "help", 0.72)
    assert band == "AMBER"
    assert pts == 5
    assert interval == "1 Day"
    assert weak is False
