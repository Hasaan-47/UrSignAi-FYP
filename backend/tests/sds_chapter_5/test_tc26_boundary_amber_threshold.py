import pytest
from tests.sds_chapter_5.conftest import eval_gesture_rule

def test_tc26_boundary_amber_threshold():
    """
    SDS Chapter 5: Business Rule 1 - TC 8
    Objective: Exact boundary condition at 0.50 confidence -> AMBER band.
    """
    band, _, _, _ = eval_gesture_rule(True, "water", "water", 0.50)
    assert band == "AMBER"
