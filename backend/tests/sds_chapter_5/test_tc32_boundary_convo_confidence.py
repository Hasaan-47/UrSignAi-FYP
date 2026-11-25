import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc32_boundary_convo_confidence():
    """
    SDS Chapter 5: Business Rule 2 - TC 6
    Objective: Confidence exactly at 0.60 accepts sign token and appends to queue.
    """
    q, _, _, _ = eval_convo_loop_rule(0.60, "water", "you", 0, ["you"])
    assert q == ["you", "water"]
