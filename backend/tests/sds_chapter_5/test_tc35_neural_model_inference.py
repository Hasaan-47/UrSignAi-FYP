import numpy as np
import pytest

def test_tc35_neural_model_inference(sds_predictor, alert_clip_path):
    """
    SDS Chapter 5: Integration Testing 1 - TC 3
    Objective: BiLSTM model inference outputs 255-class Softmax probability distribution summing to 1.0.
    """
    seq = sds_predictor._video_to_sequence(alert_clip_path)
    batch = np.expand_dims(seq, axis=0).astype(np.float32)
    probs = sds_predictor.model.predict(batch, verbose=0)[0]
    assert len(probs) == 255
    assert np.isclose(np.sum(probs), 1.0, atol=1e-3)
