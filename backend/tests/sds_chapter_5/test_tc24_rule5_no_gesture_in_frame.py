import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc24_rule5_no_gesture_in_frame():
    """
    SDS Chapter 5: Business Rule 1 - TC 6
    Objective: Hands not detected in frame -> NO_BAND, 0 XP, interval Unchanged, weak=False.
    """
    band, pts, interval, weak = eval_gesture_rule(False, "water", None, 0.0)
    assert band == "NO_BAND"
    assert pts == 0
    assert interval == "Unchanged"
    assert weak is False
