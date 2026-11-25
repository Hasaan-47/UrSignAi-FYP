import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc31_scenario5_idle_timeout():
    """
    SDS Chapter 5: Business Rule 2 - TC 5
    Objective: Empty cycles >= 4 with empty queue -> 'AUTO_PAUSED'.
    """
    q, empty, status, pause = eval_convo_loop_rule(0.10, "none", None, 3, [])
    assert empty == 4
    assert status == "AUTO_PAUSED"
