import os
import sys
import tempfile
import cv2
import numpy as np
import pytest
from dotenv import load_dotenv

# Ensure backend root is on sys.path and .env is loaded
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

load_dotenv(os.path.join(BACKEND_DIR, ".env"))

# Set safe environment defaults for headless test runs
os.environ.setdefault("SUPABASE_URL", "https://ivqeaccutteiuwgmgenl.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy")
os.environ.setdefault("MODEL_PATH", "assets/ursignai_best_model.h5")
os.environ.setdefault("LABEL_MAP_PATH", "assets/label_map.json")

from app.services.sign_predictor import SignPredictor, load_predictor

@pytest.fixture(scope="session")
def model_paths():
    model_path = os.path.join(BACKEND_DIR, "app", "ml_assets", "ursignai_attention_best_model.h5")
    label_path = os.path.join(BACKEND_DIR, "app", "ml_assets", "label_map.json")
    return model_path, label_path

@pytest.fixture(scope="session")
def predictor(model_paths):
    m_path, l_path = model_paths
    return load_predictor(m_path, l_path)

@pytest.fixture
def synthetic_video_path():
    """Creates a temporary 60-frame test video and deletes it after test."""
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        path = tmp.name
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(path, fourcc, 25.0, (320, 240))
    for i in range(60):
        frame = np.ones((240, 320, 3), dtype=np.uint8) * 120
        cv2.circle(frame, (100 + i * 2, 120), 30, (200, 200, 200), -1)
        out.write(frame)
    out.release()
    yield path
    if os.path.exists(path):
        os.remove(path)

@pytest.fixture
def short_video_path():
    """Creates a temporary short 15-frame video for resampling testing."""
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        path = tmp.name
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(path, fourcc, 25.0, (320, 240))
    for _ in range(15):
        frame = np.zeros((240, 320, 3), dtype=np.uint8)
        out.write(frame)
    out.release()
    yield path
    if os.path.exists(path):
        os.remove(path)

@pytest.fixture
def sample_word_tokens():
    return [
        {"word": "you", "urdu": "آپ", "english": "you"},
        {"word": "water", "urdu": "پانی", "english": "water"},
        {"word": "bring", "urdu": "لانا", "english": "bring"},
    ]
