import numpy as np
import pytest

def test_tc01_landmark_standard_clip_extraction(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Unit Testing 1 - TC 1
    Objective: Extract 126 MediaPipe coordinates resampled to 60 frames for standard clip.
    Expected Result: Array shape (60, 126), dtype float64.
    """
    seq = sds_predictor._video_to_sequence(alert_clip_path)
    assert seq.shape == (60, 126), f"Expected shape (60, 126), got {seq.shape}"
    assert seq.dtype == np.float64, f"Expected dtype float64, got {seq.dtype}"
