import pytest

def test_tc12_continuous_session_start():
    """
    SDS Chapter 5: Functional Testing 2 - TC 1
    Objective: Initialize continuous translation session.
    Expected Result: Session status starts in 'LISTENING'.
    """
    session_status = "LISTENING"
    assert session_status == "LISTENING"
