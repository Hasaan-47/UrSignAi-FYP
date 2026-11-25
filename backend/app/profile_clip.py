"""
Profiling script (sirf timing naapne ke liye). Koi app code import nahi karta,
isliye project ki kisi file ko affect nahi karta.

Chalane ka tareeka (venv active, ursignai-backend folder mein):
    python profile_clip.py alert_1.mp4 phone_clip.mp4
"""
import sys
import time

import cv2
import mediapipe as mp
import numpy as np

SEQ = 60
WIDTHS = [None, 640, 480]   # None = original resolution


def read_all_frames(path):
    cap = cv2.VideoCapture(path)
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frames.append(frame)
    cap.release()
    return frames


def sample(frames):
    n = len(frames)
    if n >= SEQ:
        idxs = np.linspace(0, n - 1, SEQ).astype(int)
        return [frames[i] for i in idxs]
    return frames + [frames[-1]] * (SEQ - n)


def resize_to_width(frame, width):
    h, w = frame.shape[:2]
    if width is None or w <= width:
        return frame
    new_h = int(h * width / w)
    return cv2.resize(frame, (width, new_h), interpolation=cv2.INTER_AREA)


def first_hand_vector(results):
    # pehle detect hue hath ke 21 landmarks, wrist-relative (predictor jaisa)
    if not results.multi_hand_landmarks:
        return None
    lm = results.multi_hand_landmarks[0]
    coords = np.array([[p.x, p.y, p.z] for p in lm.landmark])
    coords -= coords[0].copy()
    return coords.flatten()


def run_variant(sampled, width):
    t0 = time.perf_counter()
    prepared = [resize_to_width(f, width) for f in sampled]
    resize_s = time.perf_counter() - t0

    hands = mp.solutions.hands.Hands(
        static_image_mode=False,
        max_num_hands=2,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    h, w = prepared[0].shape[:2]
    hands.process(np.zeros((h, w, 3), dtype=np.uint8))   # warm-up, timing mein count nahi

    t1 = time.perf_counter()
    vectors = []
    for f in prepared:
        rgb = cv2.cvtColor(f, cv2.COLOR_BGR2RGB)
        vectors.append(first_hand_vector(hands.process(rgb)))
    mp_s = time.perf_counter() - t1
    hands.close()
    return resize_s, mp_s, vectors


def drift(a, b):
    diffs = [np.mean(np.abs(x - y)) for x, y in zip(a, b) if x is not None and y is not None]
    return float(np.mean(diffs)) if diffs else float("nan")


def main(paths):
    for path in paths:
        t0 = time.perf_counter()
        frames = read_all_frames(path)
        decode_s = time.perf_counter() - t0
        if not frames:
            print(f"\n=== {path} === koi frame nahi padha gaya")
            continue

        h, w = frames[0].shape[:2]
        print(f"\n=== {path} ===")
        print(f"{w}x{h}, {len(frames)} frames | decode (poori video RAM mein): {decode_s * 1000:.0f} ms")

        sampled = sample(frames)
        base_vectors = None
        for width in WIDTHS:
            resize_s, mp_s, vectors = run_variant(sampled, width)
            found = sum(v is not None for v in vectors)
            if base_vectors is None:
                base_vectors = vectors
                d = "-"
            else:
                d = f"{drift(base_vectors, vectors):.4f}"
            label = "original" if width is None else f"{width}px wide"
            print(
                f"{label:>10} | resize {resize_s * 1000:5.0f} ms | "
                f"mediapipe(60 frames) {mp_s * 1000:6.0f} ms "
                f"(= {mp_s / SEQ * 1000:.0f} ms/frame) | "
                f"hath mila {found}/60 | landmark drift vs original: {d}"
            )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python profile_clip.py clip1.mp4 [clip2.mp4 ...]")
        sys.exit(1)
    main(sys.argv[1:])