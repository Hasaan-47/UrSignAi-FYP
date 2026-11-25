import pytest

def test_tc08_video_upload_and_analysis(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Functional Testing 1 - TC 1
    Objective: Upload video bytes and predict sign within reasonable inference time.
    Expected Result: Predicted 'alert' with confidence > 0.90.
    """
    with open(alert_clip_path, "rb") as f:
        video_bytes = f.read()
    res = sds_predictor.predict_from_video_bytes(video_bytes)
    assert res["predicted_word"] == "alert"
    assert res["confidence"] > 0.90
