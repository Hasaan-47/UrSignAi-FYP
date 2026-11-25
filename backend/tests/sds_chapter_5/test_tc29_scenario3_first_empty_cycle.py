import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc29_scenario3_first_empty_cycle():
    """
    SDS Chapter 5: Business Rule 2 - TC 3
    Objective: First low/unclear cycle -> empty_count=1, queue preserved, 'LISTENING'.
    """
    q, empty, status, pause = eval_convo_loop_rule(0.35, "unclear", "you", 0, ["you"])
    assert empty == 1
    assert status == "LISTENING"
    assert q == ["you"]
