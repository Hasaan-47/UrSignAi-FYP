import pytest

def test_tc38_corrupt_video_handling(sds_predictor):
    """
    SDS Chapter 5: Integration Testing 1 - TC 6
    Objective: Controlled ValueError raised when corrupt/invalid video bytes are provided.
    """
    corrupt_bytes = b"NOT_A_REAL_MP4_HEADER_GARBAGE_BYTES_12345"
    with pytest.raises(ValueError):
        sds_predictor.predict_from_video_bytes(corrupt_bytes)
