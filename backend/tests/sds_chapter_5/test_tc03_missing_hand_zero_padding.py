import numpy as np
import pytest

def test_tc03_missing_hand_zero_padding(sds_predictor):
    """
    SDS Chapter 5: Unit Testing 1 - TC 3
    Objective: When one or both hands are absent, feature vectors are padded with 0.0.
    Expected Result: Exactly 126 floats total, 63 values for absent hand are 0.0.
    """
    frame_zeros = np.zeros((240, 320, 3), dtype=np.uint8)
    vec = sds_predictor._extract_landmarks_from_frame(frame_zeros)
    assert len(vec) == 126, f"Expected 126 floats, got {len(vec)}"
    assert np.all(vec[:63] == 0.0), "Left hand coordinates should be zero-padded"
    assert np.all(vec[63:] == 0.0), "Right hand coordinates should be zero-padded"
