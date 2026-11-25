import pytest

def test_tc02_short_clip_resampled_to_60_frames(sds_predictor, synthetic_short_clip):
    """
    SDS Chapter 5: Unit Testing 1 - TC 2
    Objective: Video with fewer than 60 frames is uniformly resampled to 60 frames.
    Expected Result: Resampled sequence shape is exactly (60, 126).
    """
    seq = sds_predictor._video_to_sequence(synthetic_short_clip)
    assert seq.shape == (60, 126), f"Expected (60, 126), got {seq.shape}"
