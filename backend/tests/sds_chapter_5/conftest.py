import os
import sys
import tempfile
import cv2
import numpy as np
import pytest
from dotenv import load_dotenv

# Ensure backend root is on sys.path
backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if backend_root not in sys.path:
    sys.path.insert(0, backend_root)

# Load env variables safely
env_path = os.path.join(backend_root, ".env")
if os.path.exists(env_path):
    load_dotenv(env_path)

os.environ.setdefault("SUPABASE_URL", "https://xyzcompany.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.fake_key")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "fake_service_role")
os.environ.setdefault("MODEL_PATH", os.path.join(backend_root, "app", "ml_assets", "ursignai_attention_best_model.h5"))
os.environ.setdefault("LABEL_MAP_PATH", os.path.join(backend_root, "app", "ml_assets", "label_map.json"))

from app.services.sign_predictor import load_predictor, get_predictor

@pytest.fixture(scope="session")
def sds_predictor():
    m_path = os.path.join(backend_root, 'app', 'ml_assets', 'ursignai_attention_best_model.h5')
    l_path = os.path.join(backend_root, 'app', 'ml_assets', 'label_map.json')
    return load_predictor(m_path, l_path)

@pytest.fixture(scope="session")
def alert_clip_path():
    """Path to known verified video clip 'alert_1.mp4'."""
    p = os.path.join(backend_root, "app", "alert_1.mp4")
    if os.path.exists(p):
        return p
    # Generate fallback 60-frame clip if missing
    tmp = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    out = cv2.VideoWriter(tmp.name, cv2.VideoWriter_fourcc(*'mp4v'), 20, (320, 240))
    for _ in range(60):
        out.write(np.zeros((240, 320, 3), dtype=np.uint8))
    out.release()
    return tmp.name

@pytest.fixture
def synthetic_short_clip():
    """Generates an 18-frame short video clip."""
    tmp = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    path = tmp.name
    out = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*'mp4v'), 20, (320, 240))
    for _ in range(18):
        frame = np.zeros((240, 320, 3), dtype=np.uint8)
        out.write(frame)
    out.release()
    yield path
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass

@pytest.fixture
def synthetic_blank_clip():
    """Generates a 60-frame blank video with no hands."""
    tmp = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    path = tmp.name
    out = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*'mp4v'), 20, (320, 240))
    for _ in range(60):
        out.write(np.zeros((240, 320, 3), dtype=np.uint8))
    out.release()
    yield path
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass

# Helper functions for Business Rules
def eval_gesture_rule(hands_detected, target, predicted, conf):
    from app.services.learning_service import _norm
    if not hands_detected:
        return "NO_BAND", 0, "Unchanged", False
    match = _norm(target) == _norm(predicted)
    if not match:
        return "RED", 0, "1 Day", True
    if conf >= 0.80:
        return "GREEN", 10, "4 Days", False
    elif conf >= 0.50:
        return "AMBER", 5, "1 Day", False
    else:
        return "RED", 0, "1 Day", True

def eval_convo_loop_rule(conf, pred_sign, last_sign, empty_count, queue):
    q = list(queue)
    if conf >= 0.40:
        if pred_sign != last_sign:
            q.append(pred_sign)
            return q, 0, "LISTENING", False
        else:
            return q, empty_count, "LISTENING", False
    else:
        new_cnt = empty_count + 1
        if new_cnt >= 2 and len(q) > 0:
            return q, new_cnt, "PAUSE_DETECTED", True
        elif new_cnt >= 4 and len(q) == 0:
            return q, new_cnt, "AUTO_PAUSED", False
        else:
            return q, new_cnt, "LISTENING", False
