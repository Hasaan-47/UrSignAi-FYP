<div align="center">

# 🤟 UrSignAI
### AI-Powered Pakistan Sign Language (PSL) Learning & Two-Way Communication Platform

[![Live Web App](https://img.shields.io/badge/Live%20Web%20App-ursignai.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://ursignai.vercel.app)
[![Live AI API](https://img.shields.io/badge/AI%20Backend-Hugging%20Face%20Spaces-F59E0B?style=for-the-badge&logo=huggingface&logoColor=white)](https://hassaan35-ursignai-api.hf.space/health)
[![Expo Profile](https://img.shields.io/badge/COMSATS%20Expo-Project%20Portfolio-0F172A?style=for-the-badge)](https://cui-career-expo.pages.dev/fa26/ursign-ai/)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-Expo%2054-0EA5E9?style=flat-square&logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-059669?style=flat-square&logo=fastapi&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-BiLSTM%20%2B%20Attention-EA580C?style=flat-square&logo=tensorflow&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-21%203D%20Landmarks-06B6D4?style=flat-square)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Urdu%20AI%20%26%20NLP-8B5CF6?style=flat-square&logo=googlegemini&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-10B981?style=flat-square&logo=supabase&logoColor=white)

**Hands Speak. AI Bridges Both Worlds.**  
*Connecting Pakistan's deaf and hearing communities across English, Urdu (اردو), and Roman Urdu — with zero human interpreter barrier.*

</div>

---

## 📊 Key Performance Highlights

| Metric | Result | Details |
| :--- | :--- | :--- |
| **Top-1 Unseen-Signer Accuracy** | **`91.85%`** | Evaluated on held-out signers with Mirror TTA |
| **Top-3 Accuracy** | **`97.88%`** | Multi-Head Self-Attention + BiLSTM temporal model |
| **Top-5 Accuracy** | **`99.14%`** | Across wrist-relative 3D hand landmark sequences |
| **Curated PSL Library** | **`255 Signs`** | Real human signer reference videos in tri-script |
| **Learning Curriculum** | **`15 Levels`** | Structured 5-sign levels with spaced repetition |
| **CPU Inference Latency** | **`~120 ms`** | Lightweight 126-feature landmark pipeline |

---

## ✨ Platform Capabilities

- **Sign-to-Voice Translation (Deaf → Hearing):** Captures 60-frame gesture clips from mobile or web, extracts 21 wrist-relative 3D hand landmarks per hand (`126` features), classifies via **BiLSTM + Self-Attention + Mirror TTA**, synthesizes natural sentences with **Google Gemini**, and speaks aloud in **Urdu & English TTS**.
- **Text-to-PSL Video Signer (Hearing → Deaf):** Type naturally in **English, Urdu, or Roman Urdu** to retrieve auto-sequenced real human PSL signer video playlists from the verified 255-sign catalog.
- **Interactive AI Practice Mode:** Instant **Green (`≥ 80%`) / Amber (`50–79%`) / Red (`< 50%`)** mastery feedback with left/right hand **Mirror Test-Time Augmentation (TTA)**.
- **255-Sign Video Dictionary:** Category filters, tri-script search, and looping real human signer demonstrations.
- **15-Level Adaptive Learning Roadmap:** Spaced-repetition review engine, daily practice streaks, XP tracking, and cloud-synced progress.
- **Grounded Urdu AI Assistant:** Powered by **Google Gemini** with tool calling to answer PSL questions in Urdu, Roman Urdu, and English while embedding playable dictionary sign video cards directly in chat.
- **Role-Gated Security & Admin Console:** Google OAuth + Email authentication, PostgreSQL **Row-Level Security (RLS)**, live analytics, and catalog CRUD management.

---

## 🏗️ System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                     MOBILE & WEB CLIENT (Vercel CDN)                     │
│        React Native • Expo Router • Expo Web SPA • Urdu/EN TTS           │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │ HTTPS REST API
                                ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              CLOUD AI BACKEND (Hugging Face Spaces ZeroGPU)              │
│  FastAPI • MediaPipe Hands (126-D) • BiLSTM + Attention • Google Gemini  │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │ SQL / Auth / Storage
                                ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     DATA & AUTH LAYER (Supabase)                         │
│        PostgreSQL + Row-Level Security • Google OAuth • Video CDN        │
└──────────────────────────────────────────────────────────────────────────┘
```

### Two-Way AI Pipelines
1. **Sign → Voice:** `Camera Clip (60 frames)` → `MediaPipe 3D (21 joints × 2 hands = 126 wrist-relative features)` → `BiLSTM + Multi-Head Self-Attention + Mirror TTA` → `Gemini Sentence Synthesis + Urdu/EN TTS`
2. **Text → PSL Video:** `Tri-Script Input (EN / Urdu / Roman)` → `Normalized Catalog Lookup (255 signs)` → `Auto-Sequenced Real Human Signer Playlist`

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (Mobile & Web)** | React Native, Expo SDK 54, Expo Router, TypeScript, Vercel |
| **Backend & Deployment** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, Hugging Face Spaces (ZeroGPU) |
| **Computer Vision & DL** | TensorFlow / Keras (BiLSTM + Self-Attention), MediaPipe Hands, OpenCV, NumPy |
| **Multilingual AI & NLP** | Google Gemini (Tool Calling, Sentence Synthesis, Urdu/Roman Urdu/English Chat) |
| **Database & Auth** | Supabase (PostgreSQL, Row-Level Security, Google OAuth, Storage) |

---

## 📂 Repository Structure

```text
UrSignAi-FYP/
├── backend/              # FastAPI REST API, MediaPipe + BiLSTM inference, Gemini services & tests
├── mobile/               # React Native + Expo mobile & web SPA (deployed on Vercel)
├── ml/                   # Landmark preprocessing, training notebooks & evaluation scripts
├── label_map.json        # PSL vocabulary class mapping
└── README.md             # Project documentation
```

---

## 🚀 Local Setup

### 1. Backend (FastAPI + AI Inference)
```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Add SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, and GEMINI_API_KEY in .env

uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend (Expo Mobile & Web)
```bash
cd mobile
npm install

# Run on Web or Expo Go
npx expo start
```

### 3. Automated Testing
```bash
cd backend
pytest tests/ -v
```

---

## 👥 Project Team & Supervision

**COMSATS University Islamabad** — Department of Computer Science (`BS Data Science, 2023–2027`)

- **Muhammad Hassan Zafar** (`SP23-BDS-057`) — AI/ML Pipeline, FastAPI Backend, Cloud Deployment & Full-Stack Development  
  [GitHub](https://github.com/Hasaan-47) • [LinkedIn](https://www.linkedin.com/in/hassaan-zafar-34488541b/) • `hassaanch575@gmail.com`
- **Bilal Mehmood** (`SP23-BDS-058`) — Co-Developer • Mobile UI/UX, Backend Integration & QA Testing  
  `mehmoodbilal177@gmail.com`
- **Supervisor:** **Dr. Nusrat Shaheen** — Faculty Advisor, Department of Computer Science, CUI

---

<div align="center">
  Built with ❤️ for inclusive communication in Pakistan • <a href="https://ursignai.vercel.app">Try UrSignAI Live</a>
</div>
