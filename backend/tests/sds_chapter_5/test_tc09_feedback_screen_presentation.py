import pytest

def test_tc09_feedback_screen_presentation(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Functional Testing 1 - TC 2
    Objective: Assign green badge/band for confidence >= 0.80.
    Expected Result: feedback_band == 'green'.
    """
    with open(alert_clip_path, "rb") as f:
        video_bytes = f.read()
    res = sds_predictor.predict_from_video_bytes(video_bytes)
    assert res["feedback_band"] == "green"
