import pytest
from tests.sds_chapter_5.conftest import eval_convo_loop_rule

def test_tc27_scenario1_new_distinct_sign():
    """
    SDS Chapter 5: Business Rule 2 - TC 1
    Objective: Conf >= 0.40 and pred != last -> appended 'you', empty=0, 'LISTENING'.
    """
    q, empty, status, pause = eval_convo_loop_rule(0.88, "you", None, 0, [])
    assert q == ["you"]
    assert empty == 0
    assert status == "LISTENING"
    assert pause is False
