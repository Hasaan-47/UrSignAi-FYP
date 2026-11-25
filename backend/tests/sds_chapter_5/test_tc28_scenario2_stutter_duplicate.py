import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc28_scenario2_stutter_duplicate():
    """
    SDS Chapter 5: Business Rule 2 - TC 2
    Objective: Stutter repeated gesture discarded, queue unchanged, 'LISTENING'.
    """
    q, empty, status, pause = eval_convo_loop_rule(0.85, "you", "you", 0, ["you"])
    assert q == ["you"]
    assert status == "LISTENING"
