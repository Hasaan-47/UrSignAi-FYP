"""
Video se ~2.5s ka clip kaat'ta hai (sirf timing test ke liye).
Project ka koi code import nahi karta.

Chalane ka tareeka (venv active, ursignai-backend folder mein):
    python make_test_clip.py input.mp4 output.mp4            # beech se kaatega
    python make_test_clip.py input.mp4 output.mp4 3.5        # 3.5 second se kaatega
"""
import sys

import cv2

SECONDS = 2.5


def main(src, out, start_sec=None):
    cap = cv2.VideoCapture(src)
    if not cap.isOpened():
        print(f"{src} khul nahi saki")
        sys.exit(1)

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    want = int(round(fps * SECONDS))
    if start_sec is None:
        start = max(0, (total - want) // 2)          # video ke beech se
    else:
        start = int(round(start_sec * fps))
        start = max(0, min(start, max(0, total - want)))   # video se bahar na jaye
    cap.set(cv2.CAP_PROP_POS_FRAMES, start)

    writer = cv2.VideoWriter(out, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    written = 0
    while written < want:
        ok, frame = cap.read()
        if not ok:
            break
        writer.write(frame)
        written += 1
    writer.release()
    cap.release()

    print(
        f"{out} bani: {w}x{h}, {written} frames, {written / fps:.2f}s, "
        f"{start / fps:.2f}s se {(start + written) / fps:.2f}s tak"
    )


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        print("Usage: python make_test_clip.py input.mp4 output.mp4 [start_second]")
        sys.exit(1)
    start = float(sys.argv[3]) if len(sys.argv) == 4 else None
    main(sys.argv[1], sys.argv[2], start)