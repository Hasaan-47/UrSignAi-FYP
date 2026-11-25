import numpy as np
import pytest
from app.services.translation_service import MIN_HAND_FRAME_RATIO

def test_tc04_no_hands_detected_handling(sds_predictor, synthetic_short_clip):
    """
    SDS Chapter 5: Unit Testing 1 - TC 4
    Objective: Clips with hand presence ratio below threshold are flagged as no hands.
    Expected Result: Hand ratio < MIN_HAND_FRAME_RATIO (0.15).
    """
    seq = sds_predictor._video_to_sequence(synthetic_short_clip)
    hand_frames = sum(1 for f_vec in seq if np.any(f_vec != 0.0))
    ratio = hand_frames / 60.0
    assert ratio < MIN_HAND_FRAME_RATIO, f"Ratio {ratio} should be < {MIN_HAND_FRAME_RATIO}"
