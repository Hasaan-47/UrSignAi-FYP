"""
Module 5 -- translation service.

Existing SignPredictor (Module 3) ko reuse karta hai, us ke upar 3 cheezein lagata hai:
  1. no-hands detection
  2. confidence threshold
  3. vocabulary filter (sirf translation_vocab mein enabled words user ko dikhte hain)

NOTE: yeh predictor ke _video_to_sequence aur model ko seedha use karta hai
(private member). Agar kabhi sign_predictor.py refactor karo, to yahan check karna.
"""

import logging
import os
import tempfile
import threading
import time
from typing import Dict

import cv2
import numpy as np

from app.core.supabase_client import supabase_admin
from app.services.sign_predictor import get_predictor

# uvicorn ka logger: INFO lines terminal mein dikhti hain (raw proof ke liye)
logger = logging.getLogger("uvicorn.error")

# ---- Config (placeholders: live testing ke baad tune honge) -------------
ACCEPT_CONFIDENCE = 0.40      # Relaxed to 0.40 for live continuous signing (matches Practice tab)
GREEN_CONFIDENCE = 0.70       # Confident signs >= 70%
MIN_HAND_FRAME_RATIO = 0.12   # 12% (7/60 frames) so fast dynamic gestures like 'water' are recognized
JUNK_LABELS = {"test2", "test_word", "s"}

MSG_NO_HANDS = "Position hands in frame"
MSG_UNCLEAR = "Sign unclear, please repeat"

# ---- Vocabulary cache ----------------------------------------------------
_vocab: Dict[str, dict] = {}
_vocab_loaded = False
_vocab_lock = threading.Lock()

# MediaPipe Hands shared aur stateful hai: ek waqt mein ek hi inference
_infer_lock = threading.Lock()


def reload_vocab() -> Dict[str, dict]:
    """translation_vocab se enabled words dobara load karta hai."""
    global _vocab, _vocab_loaded
    res = (
        supabase_admin.table("translation_vocab")
        .select("word, urdu_word, english, source, accuracy")
        .eq("enabled", True)
        .execute()
    )
    new_vocab: Dict[str, dict] = {}
    for row in res.data or []:
        word = row["word"]
        if word in JUNK_LABELS or not row.get("urdu_word"):
            continue
        new_vocab[word] = {
            "urdu": row["urdu_word"],
            "english": row["english"],
            "source": row["source"],
            "accuracy": row.get("accuracy"),
        }
    with _vocab_lock:
        _vocab = new_vocab
        _vocab_loaded = True
    logger.info("[translate] vocab loaded: %d enabled words", len(new_vocab))
    return new_vocab


def get_vocab() -> Dict[str, dict]:
    if not _vocab_loaded:
        reload_vocab()
    return _vocab


def vocab_summary() -> dict:
    vocab = get_vocab()
    by_source: Dict[str, int] = {}
    for entry in vocab.values():
        by_source[entry["source"]] = by_source.get(entry["source"], 0) + 1
    return {
        "total_enabled": len(vocab),
        "by_source": by_source,
        "words": sorted(vocab.keys()),
    }


def _result(status: str, message: str, ms: int, **kwargs) -> dict:
    base = {
        "status": status,
        "message": message,
        "word": None,
        "urdu": None,
        "english": None,
        "confidence": 0.0,
        "level": None,
        "reason": None,
        "hand_frame_ratio": 0.0,
        "inference_ms": ms,
        "top3": [],
    }
    base.update(kwargs)
    return base


SEQ_LEN = 60   # model ka input fixed (60, 126) hai


def _fast_sequence(predictor, video_path: str):
    """
    predictor._video_to_sequence jaisa hi (60, 126) deta hai, lekin:
      - poori video RAM mein load nahi karta, sirf wo 60 frames padhta hai jo chahiye
      - decode aur MediaPipe ka waqt alag alag naapta hai
    Frame chunne ka tareeka predictor jaisa hi hai (linspace / last frame se pad).
    Return: (sequence, decode_ms, landmarks_ms, note)
    """
    cap = cv2.VideoCapture(video_path)
    try:
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if total <= 0:
            # frame count nahi mila: purane (sahi) tareeke par wapas
            cap.release()
            t = time.perf_counter()
            seq = predictor._video_to_sequence(video_path)
            return seq, 0, int((time.perf_counter() - t) * 1000), "fallback_no_count"

        if total >= SEQ_LEN:
            idxs = np.linspace(0, total - 1, SEQ_LEN).astype(int)
        else:
            idxs = np.concatenate(
                [np.arange(total), np.full(SEQ_LEN - total, total - 1)]
            )

        needed = sorted(set(int(i) for i in idxs))
        vectors = {}
        decode_s = 0.0
        lm_s = 0.0
        pos = 0
        last_vec = None

        for target in needed:
            t = time.perf_counter()
            ok = True
            while pos < target:            # beech ke frames skip (convert nahi hote)
                if not cap.grab():
                    ok = False
                    break
                pos += 1
            frame = None
            if ok:
                ok, frame = cap.read()
                if ok:
                    pos += 1
            decode_s += time.perf_counter() - t
            if not ok or frame is None:
                break

            t = time.perf_counter()
            last_vec = predictor._extract_landmarks_from_frame(frame)
            lm_s += time.perf_counter() - t
            vectors[target] = last_vec

        if not vectors:
            raise ValueError("No frames could be read from the uploaded video.")

        note = "ok" if len(vectors) == len(needed) else "count_mismatch"
        seq = np.array([vectors.get(int(i), last_vec) for i in idxs])   # (60, 126)
        return seq, int(decode_s * 1000), int(lm_s * 1000), note
    finally:
        cap.release()


def warm_up() -> None:
    """Server start par vocab, MediaPipe aur Keras model ko garam kar deta hai,
    taake pehla asli clip 14 second na le."""
    t0 = time.perf_counter()
    try:
        predictor = get_predictor()
        get_vocab()
        vocab_ms = int((time.perf_counter() - t0) * 1000)
        with _infer_lock:
            t1 = time.perf_counter()
            predictor._extract_landmarks_from_frame(np.zeros((720, 1280, 3), dtype=np.uint8))
            mp_ms = int((time.perf_counter() - t1) * 1000)
            t2 = time.perf_counter()
            predictor.model.predict(np.zeros((1, SEQ_LEN, 126), dtype=np.float32), verbose=0)
            model_ms = int((time.perf_counter() - t2) * 1000)
        logger.info(
            "[translate] WARMUP vocab=%dms mediapipe=%dms model=%dms total=%dms",
            vocab_ms, mp_ms, model_ms, int((time.perf_counter() - t0) * 1000),
        )
    except Exception as e:   # warm-up fail ho to bhi server chalta rahe
        logger.warning("[translate] warm-up failed: %s", e)


def translate_clip(video_bytes: bytes, suffix: str = ".mp4") -> dict:
    t0 = time.perf_counter()
    predictor = get_predictor()   # RuntimeError agar model load nahi hua
    vocab = get_vocab()
    setup_ms = int((time.perf_counter() - t0) * 1000)

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(video_bytes)
        tmp_path = tmp.name

    probs = None
    hand_ratio = 0.0
    decode_ms = 0
    lm_ms = 0
    model_ms = 0
    note = "ok"
    try:
        # video ki info (sirf logging ke liye, cheap)
        cap = cv2.VideoCapture(tmp_path)
        video_info = "%dx%d, %d frames, %.1f fps" % (
            int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
            int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
            int(cap.get(cv2.CAP_PROP_FRAME_COUNT)),
            cap.get(cv2.CAP_PROP_FPS),
        )
        cap.release()

        with _infer_lock:
            # Use proven sequential video decoding (identical to Practice tab)
            try:
                sequence = predictor._video_to_sequence(tmp_path)
            except Exception:
                sequence, decode_ms, lm_ms, note = _fast_sequence(predictor, tmp_path)

            hand_ratio = float(np.mean(np.any(sequence != 0, axis=1)))
            if hand_ratio >= MIN_HAND_FRAME_RATIO:
                t2 = time.perf_counter()
                batch = np.expand_dims(sequence, axis=0)         # (1, 60, 126)
                probs = predictor.model.predict(batch, verbose=0)[0]
                model_ms = int((time.perf_counter() - t2) * 1000)
    finally:
        os.remove(tmp_path)

    total_ms = int((time.perf_counter() - t0) * 1000)
    logger.info(
        "[translate] TIMING setup=%dms decode=%dms landmarks=%dms model=%dms total=%dms | %s | %.0f KB | %s",
        setup_ms, decode_ms, lm_ms, model_ms, total_ms, video_info, len(video_bytes) / 1024, note,
    )
    ms = total_ms

    # ---- 1) hath nahi mile ----
    if probs is None:
        logger.info("[translate] no_hands hand_ratio=%.2f ms=%d", hand_ratio, ms)
        return _result(
            "no_hands", MSG_NO_HANDS, ms,
            reason="no_hands", hand_frame_ratio=round(hand_ratio, 3),
        )

    # ---- top-3 (debug / proof ke liye) ----
    top_idx = np.argsort(probs)[::-1][:3]
    top3 = []
    for i in top_idx:
        w = predictor.idx_to_word[int(i)]
        top3.append({
            "word": w,
            "confidence": round(float(probs[i]), 4),
            "in_vocab": w in vocab,
        })

    best = top3[0]
    word, conf = best["word"], best["confidence"]
    entry = vocab.get(word)

    # Smart Vocab Fallback: If top prediction is not in active vocab, check 2nd or 3rd prediction!
    if entry is None:
        for alt in top3[1:]:
            if alt["in_vocab"] and alt["confidence"] >= ACCEPT_CONFIDENCE:
                best = alt
                word, conf = best["word"], best["confidence"]
                entry = vocab.get(word)
                break

    common = dict(
        confidence=conf,
        hand_frame_ratio=round(hand_ratio, 3),
        top3=top3,
    )

    # ---- 2) confidence kam ----
    if conf < ACCEPT_CONFIDENCE or word.lower() == "nothing":
        logger.info("[translate] unclear low_confidence %s %.3f ms=%d", word, conf, ms)
        return _result("unclear", MSG_UNCLEAR, ms, reason="low_confidence", **common)

    # ---- 3) word vocabulary mein nahi ----
    if entry is None:
        logger.info("[translate] unclear not_in_vocab %s %.3f ms=%d", word, conf, ms)
        return _result("unclear", MSG_UNCLEAR, ms, reason="not_in_vocab", **common)

    # ---- 4) theek ----
    level = "green" if conf >= GREEN_CONFIDENCE else "amber"
    logger.info("[translate] ok %s %.3f %s ms=%d", word, conf, level, ms)
    return _result(
        "ok", "OK", ms,
        word=word, urdu=entry["urdu"], english=entry["english"],
        level=level, **common,
    )