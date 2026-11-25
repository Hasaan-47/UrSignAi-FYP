# UrSign AI — Pakistan Sign Language (PSL) Recognition, Learning & Translation

UrSign AI is an end-to-end AI-powered mobile and backend platform designed to bridge the communication barrier for the Deaf and Non-Verbal community in Pakistan. It provides real-time Pakistan Sign Language (PSL) recognition, interactive structured learning with spaced repetition, and continuous sign-to-voice translation.

---

## 🌟 Core Modules

1. **Module 1: Authentication & User Progress**
   - User sign-up, sign-in, daily practice streaks, and gamification tracking (XP points).
2. **Module 2: PSL Sign Dictionary**
   - Searchable bilingual (English & Urdu) dictionary of 255+ PSL concepts with category filtering and video reference streaming.
3. **Module 3: Real-Time Sign Practice & Recognition**
   - Camera video upload, MediaPipe 126-D coordinate extraction, BiLSTM inference with 3-Band Confidence scoring (Green >= 0.80, Amber 0.50-0.79, Red < 0.50).
4. **Module 4: Structured Learning & Spaced Repetition**
   - Spaced Repetition System (SRS) review engine scheduling (4-day retention interval, 1-day decay interval, weak sign revision).
5. **Module 5: Continuous Sign-to-Voice Translation**
   - Live continuous camera gesture pipeline, token accumulation, stutter de-duplication, pause detection, and bilingual TTS playback.

---

## 🏗️ Architecture & Tech Stack

- **Mobile App**: React Native (Expo SDK 54), TypeScript, Expo Camera, Expo AV.
- **Backend API**: Python 3.12, FastAPI, Uvicorn, Pydantic v2.
- **AI Core**:
  - **Feature Extraction**: Google MediaPipe Holistic (126 coordinates: 21 landmarks × 3 coords × 2 hands).
  - **Sequence Resampling**: Uniform 60-frame linear interpolation.
  - **Deep Learning Model**: Bidirectional LSTM (128 units) + Multi-Head Temporal Self-Attention (4 heads, key_dim=256) + Dense classification across 255 classes.
  - **Framework**: TensorFlow / Keras 2.16+.
- **Database & Storage**: Supabase (PostgreSQL with Row-Level Security, Supabase Storage).

---

## 🚀 Getting Started

### 1. Backend Setup

`ash
cd backend

# Create & activate virtual environment
python -m venv venv
.\venv\Scripts\activate   # On Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env and supply your Supabase and Gemini credentials

# Start FastAPI server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
`

### 2. Run Automated Pytest Suites

`ash
cd backend

# Run all 48 modular tests across Modules 1 to 5
pytest tests/ -v

# Run 43 SDS Chapter 5 automated verification tests
pytest tests/sds_chapter_5/ -v
`

### 3. Mobile App Setup

`ash
cd mobile

# Install dependencies
npm install

# Start Expo development server
npx expo start
`

---

## 🧪 Testing & Verification
The system includes comprehensive automated testing using **Pytest**:
- **48 Modular Tests** covering Auth, Dictionary, Inference, SRS, and Voice Synthesis.
- **43 SDS Chapter 5 Specification Tests** verifying media extraction, decision tables, and integration pipelines.
- 100% Pass Rate across all test cases.

---

## 📜 License
Developed as part of the Final Year Project (FYP) for Computer Science. All rights reserved.