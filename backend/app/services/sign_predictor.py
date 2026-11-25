"""
Module 3 — Sign Recognition Inference Service

Loads the trained BiLSTM + Self-Attention model once at startup and exposes
a single function, predict_from_video(), that takes a raw video file (bytes)
and returns the predicted sign + confidence.

Preprocessing here MUST exactly match what was used to build final_combined_dataset.npz
in Colab: 60 frames, 126 features per frame (63 left hand + 63 right hand,
each landmark wrist-relative normalized). If Colab used a different
normalization (e.g. dividing by a scale factor, or normalizing per-axis),
update _normalize_hand() to match — mismatched preprocessing is the #1 cause
of a model that scores 91% offline but performs badly in production.
"""

import os
import tempfile
from typing import Optional

import cv2
import numpy as np
import tensorflow as tf
import mediapipe as mp
from tensorflow.keras.layers import Layer, MultiHeadAttention, LayerNormalization, Dropout


class TemporalSelfAttention(Layer):
    """
    Must match the class defined in Colab Cell 9 EXACTLY — this is what
    ursignai_attention_best_model.h5 was built and saved with. If you ever
    change the architecture in Colab, update this class to match, or the
    model will fail to load (or worse, load with wrong weights silently).
    """

    def __init__(self, d_model, num_heads=4, **kwargs):
        super(TemporalSelfAttention, self).__init__(**kwargs)
        self.d_model = d_model
        self.num_heads = num_heads
        self.mha = MultiHeadAttention(num_heads=num_heads, key_dim=d_model)
        self.layernorm = LayerNormalization(epsilon=1e-6)
        self.dropout = Dropout(0.2)

    def call(self, inputs):
        attn_output = self.mha(query=inputs, value=inputs, key=inputs)
        attn_output = self.dropout(attn_output)
        return self.layernorm(inputs + attn_output)

    def get_config(self):
        # Needed so Keras knows how to reconstruct this layer when loading
        # the saved .h5 file — without this, d_model/num_heads won't be
        # passed back into __init__ correctly on load.
        config = super(TemporalSelfAttention, self).get_config()
        config.update({"d_model": self.d_model, "num_heads": self.num_heads})
        return config

# ---- Config -----------------------------------------------------------
SEQUENCE_LENGTH = 60          # frames per clip, must match training
NUM_LANDMARKS_PER_HAND = 21   # MediaPipe Hands standard
COORDS_PER_LANDMARK = 3       # x, y, z
FEATURES_PER_HAND = NUM_LANDMARKS_PER_HAND * COORDS_PER_LANDMARK  # 63
TOTAL_FEATURES = FEATURES_PER_HAND * 2  # 126 (left + right)

# Confidence bands for Green/Amber/Red feedback (SDS Module 3).
# ASSUMPTION — not yet confirmed against your SDS spec. Tune these once
# you've run a few live tests; for now they're a reasonable starting point
# given your per-word report (most correct predictions are near-100% conf,
# weak classes cluster under ~60%).
CONFIDENCE_GREEN = 0.80   # confident, correct-looking prediction
CONFIDENCE_AMBER = 0.50   # uncertain — ask user to retry
# below CONFIDENCE_AMBER => RED — likely wrong / sign not recognized

# Motion and hand presence thresholds to prevent blank/face-only predictions
MIN_HAND_FRAME_RATIO = 0.20   # at least 20% of frames (12/60) must contain detected hand landmarks
MIN_MOTION_VARIANCE = 0.0015  # hands must display active dynamic movement, not standing still


class SignPredictor:
    def __init__(self, model_path: str, label_map_path: str):
        import json

        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model not found at {model_path}")
        if not os.path.exists(label_map_path):
            raise FileNotFoundError(f"label_map.json not found at {label_map_path}")

        self.model = tf.keras.models.load_model(
            model_path,
            compile=False,
            custom_objects={"TemporalSelfAttention": TemporalSelfAttention},
        )

        with open(label_map_path, "r") as f:
            word_to_idx = json.load(f)
        # Invert so we can go index -> word after argmax
        self.idx_to_word = {v: k for k, v in word_to_idx.items()}

        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )

    def _normalize_hand(self, landmarks) -> np.ndarray:
        """
        Wrist-relative normalization: subtract the wrist (landmark 0) position
        from every landmark in the hand, so the representation is translation-
        invariant. Matches the training-time preprocessing described in project
        notes. If Colab also scaled by hand size, add that here.
        """
        coords = np.array([[lm.x, lm.y, lm.z] for lm in landmarks.landmark])
        wrist = coords[0].copy()
        coords -= wrist
        return coords.flatten()  # shape (63,)

    def _extract_landmarks_from_frame(self, frame_bgr) -> np.ndarray:
        """
        Returns a (126,) vector: [left_hand(63), right_hand(63)].
        Missing hand(s) are zero-filled — matches how training data handles
        frames where a hand is out of view.
        """
        frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        results = self.hands.process(frame_rgb)

        left = np.zeros(FEATURES_PER_HAND)
        right = np.zeros(FEATURES_PER_HAND)

        if results.multi_hand_landmarks and results.multi_handedness:
            for hand_landmarks, handedness in zip(
                results.multi_hand_landmarks, results.multi_handedness
            ):
                # NOTE: MediaPipe's handedness label is from the CAMERA'S
                # perspective (mirrored), which caused the left/right swap bug
                # in the earlier build. MediaPipe labels a hand "Left" when it
                # is the subject's right hand in a front-facing/selfie camera
                # feed (image not flipped). Flip this mapping here if your
                # mobile app does NOT mirror the preview — verify against a
                # known test clip before trusting it.
                label = handedness.classification[0].label  # "Left" or "Right"
                vec = self._normalize_hand(hand_landmarks)
                if label == "Left":
                    right[:] = vec  # camera "Left" == subject's right hand
                else:
                    left[:] = vec

        return np.concatenate([left, right])  # (126,)

    def _video_to_sequence(self, video_path: str) -> np.ndarray:
        """
        Reads the video, extracts per-frame landmarks, and resamples to
        exactly SEQUENCE_LENGTH frames (uniform sampling if the clip has
        more frames, zero-padding at the end if it has fewer).
        Returns shape (SEQUENCE_LENGTH, TOTAL_FEATURES) = (60, 126).
        """
        cap = cv2.VideoCapture(video_path)
        frames = []
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            frames.append(frame)
        cap.release()

        if len(frames) == 0:
            raise ValueError("No frames could be read from the uploaded video.")

        # Uniformly sample/pad to SEQUENCE_LENGTH
        if len(frames) >= SEQUENCE_LENGTH:
            idxs = np.linspace(0, len(frames) - 1, SEQUENCE_LENGTH).astype(int)
            sampled_frames = [frames[i] for i in idxs]
        else:
            sampled_frames = frames + [frames[-1]] * (SEQUENCE_LENGTH - len(frames))

        sequence = np.array(
            [self._extract_landmarks_from_frame(f) for f in sampled_frames]
        )  # (60, 126)
        return sequence

    def predict_from_video_bytes(self, video_bytes: bytes, suffix: str = ".mp4") -> dict:
        """
        Main entry point. Takes raw uploaded video bytes, returns:
        {
            "predicted_word": str,
            "confidence": float,       # 0-1
            "feedback_band": "green" | "amber" | "red",
            "top3": [{"word": str, "confidence": float}, ...]
        }
        """
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(video_bytes)
            tmp_path = tmp.name

        try:
            sequence = self._video_to_sequence(tmp_path)  # (60, 126)

            # 1. Hand Presence Validation:
            # Each frame is 126 values. If no hands detected, all 126 are 0.
            hand_frames = np.any(sequence != 0, axis=1)  # shape (60,)
            hand_ratio = float(np.mean(hand_frames))

            if hand_ratio < MIN_HAND_FRAME_RATIO:
                return {
                    "predicted_word": "No Hands Detected",
                    "confidence": 0.0,
                    "feedback_band": "red",
                    "top3": [],
                    "message": "No hands detected in the frame. Please keep your hands visible while signing.",
                }

            # 2. Movement / Stillness Validation:
            # If the user is standing still, variance across active frames is near zero.
            active_frames = sequence[hand_frames]
            if len(active_frames) >= 6:
                motion_variance = float(np.mean(np.std(active_frames, axis=0)))
                if motion_variance < MIN_MOTION_VARIANCE:
                    return {
                        "predicted_word": "No Sign Movement Detected",
                        "confidence": 0.0,
                        "feedback_band": "red",
                        "top3": [],
                        "message": "Movement was too stationary. Please perform the full sign gesture.",
                    }

            # 3. Model Inference:
            batch = np.expand_dims(sequence, axis=0)       # (1, 60, 126)
            probs = self.model.predict(batch, verbose=0)[0]  # (255,)

            top_idx = np.argsort(probs)[::-1][:3]
            top3 = [
                {"word": self.idx_to_word[int(i)], "confidence": float(probs[i])}
                for i in top_idx
            ]

            best = top3[0]
            confidence = float(best["confidence"])
            word = best["word"]

            # 4. Filter spurious / blank class predictions (e.g. "nothing" or very low confidence):
            if word.lower() == "nothing" or confidence < 0.40:
                return {
                    "predicted_word": "Sign Not Recognized",
                    "confidence": round(confidence, 3),
                    "feedback_band": "red",
                    "top3": top3,
                    "message": "Sign gesture could not be recognized with confidence. Please try again.",
                }

            if confidence >= CONFIDENCE_GREEN:
                band = "green"
            elif confidence >= CONFIDENCE_AMBER:
                band = "amber"
            else:
                band = "red"

            return {
                "predicted_word": word,
                "confidence": confidence,
                "feedback_band": band,
                "top3": top3,
                "message": "Sign recognized.",
            }
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)


# ---- Singleton loader ---------------------------------------------------
# FastAPI will call get_predictor() once at startup (see app/main.py wiring
# below) so the model is loaded into memory exactly once, not per-request.
_predictor: Optional[SignPredictor] = None


def load_predictor(model_path: str, label_map_path: str) -> SignPredictor:
    global _predictor
    _predictor = SignPredictor(model_path, label_map_path)
    return _predictor


def get_predictor() -> SignPredictor:
    if _predictor is None:
        raise RuntimeError(
            "Predictor not loaded yet. Call load_predictor() during app startup."
        )
    return _predictor