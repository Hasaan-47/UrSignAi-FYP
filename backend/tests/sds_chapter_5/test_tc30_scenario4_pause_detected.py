import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc30_scenario4_pause_detected():
    """
    SDS Chapter 5: Business Rule 2 - TC 4
    Objective: Empty cycles >= 2 with non-empty queue -> 'PAUSE_DETECTED', signal pause=True.
    """
    q, empty, status, pause = eval_convo_loop_rule(0.28, "unclear", "want", 1, ["you", "want"])
    assert empty == 2
    assert status == "PAUSE_DETECTED"
    assert pause is True
