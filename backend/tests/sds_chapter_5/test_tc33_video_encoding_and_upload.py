import pytest

def test_tc33_video_encoding_and_upload(alert_clip_path):
    """
    SDS Chapter 5: Integration Testing 1 - TC 1
    Objective: Ensure recorded video clip encodes valid non-zero byte array for upload.
    """
    with open(alert_clip_path, "rb") as f:
        video_bytes = f.read()
    assert len(video_bytes) > 0, "Video bytes should not be empty"
