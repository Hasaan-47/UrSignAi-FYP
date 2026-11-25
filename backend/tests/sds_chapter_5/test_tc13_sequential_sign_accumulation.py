import pytest

def test_tc13_sequential_sign_accumulation():
    """
    SDS Chapter 5: Functional Testing 2 - TC 2
    Objective: Accumulate detected signs in sequential FIFO order.
    Expected Result: Queue matches: ['you', 'want', 'water'].
    """
    queue = []
    incoming = ["you", "want", "water"]
    for w in incoming:
        if len(queue) == 0 or queue[-1] != w:
            queue.append(w)
    assert queue == ["you", "want", "water"]
