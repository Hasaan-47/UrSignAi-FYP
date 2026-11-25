import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc25_boundary_green_threshold():
    """
    SDS Chapter 5: Business Rule 1 - TC 7
    Objective: Exact boundary condition at 0.80 confidence -> GREEN band.
    """
    band, _, _, _ = eval_gesture_rule(True, "water", "water", 0.80)
    assert band == "GREEN"
