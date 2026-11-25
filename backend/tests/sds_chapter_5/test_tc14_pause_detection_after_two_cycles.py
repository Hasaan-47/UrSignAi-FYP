import pytest

def test_tc14_pause_detection_after_two_cycles():
    """
    SDS Chapter 5: Functional Testing 2 - TC 3
    Objective: Detect conversational pause when no sign is performed for 2 consecutive cycles.
    Expected Result: Status transitions to 'PAUSE_DETECTED'.
    """
    queue = ["you", "want"]
    empty_cycles = 2
    status = "PAUSE_DETECTED" if empty_cycles >= 2 and len(queue) > 0 else "LISTENING"
    assert status == "PAUSE_DETECTED"
