import pytest

def test_tc39_empty_zero_byte_video_handling(sds_predictor):
    """
    SDS Chapter 5: Integration Testing 1 - TC 7
    Objective: Controlled ValueError raised when empty 0-byte video is supplied.
    """
    empty_bytes = b""
    with pytest.raises(ValueError):
        sds_predictor.predict_from_video_bytes(empty_bytes)
