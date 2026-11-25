import numpy as np
import pytest

def test_tc34_landmark_extraction_and_shaping(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Integration Testing 1 - TC 2
    Objective: Convert video to (1, 60, 126) float32 batch tensor matching model input.
    """
    seq = sds_predictor._video_to_sequence(alert_clip_path)
    batch = np.expand_dims(seq, axis=0).astype(np.float32)
    assert batch.shape == (1, 60, 126)
    assert batch.dtype == np.float32
