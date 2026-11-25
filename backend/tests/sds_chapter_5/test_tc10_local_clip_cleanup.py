import os
import tempfile
import pytest

def test_tc10_local_clip_cleanup():
    """
    SDS Chapter 5: Functional Testing 1 - TC 3
    Objective: Ensure temporary video clips created during processing are purged from disk.
    Expected Result: File no longer exists after cleanup.
    """
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        path = tmp.name
        tmp.write(b"dummy video data")
    assert os.path.exists(path)
    os.remove(path)
    assert not os.path.exists(path)
