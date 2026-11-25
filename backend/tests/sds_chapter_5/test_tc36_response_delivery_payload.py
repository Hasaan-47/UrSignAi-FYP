import pytest

def test_tc36_response_delivery_payload(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Integration Testing 1 - TC 4
    Objective: Complete prediction payload delivers predicted_word, confidence, and feedback_band.
    """
    with open(alert_clip_path, "rb") as f:
        b = f.read()
    res = sds_predictor.predict_from_video_bytes(b)
    assert res["predicted_word"] == "alert"
    assert res["confidence"] > 0.90
    assert "feedback_band" in res
