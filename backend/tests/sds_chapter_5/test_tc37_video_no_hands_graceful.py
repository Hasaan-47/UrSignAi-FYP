import pytest

def test_tc37_video_no_hands_graceful(sds_predictor, synthetic_blank_clip):
    """
    SDS Chapter 5: Integration Testing 1 - TC 5
    Objective: Blank video with no hands is handled gracefully without server exception.
    """
    with open(synthetic_blank_clip, "rb") as f:
        b = f.read()
    res = sds_predictor.predict_from_video_bytes(b)
    assert res is not None
    assert "predicted_word" in res
