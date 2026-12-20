"""
UrSignAI Backend — entrypoint.
"status": "Module 1 — auth + user + progress routes wired in. Module 2 — signs dictionary routes wired in. Module 3 — sign prediction route wired in. Module 4 — learning routes wired in. Module 5 — sign-to-voice translate route wired in. Module 6 — text-to-sign video retrieval route wired in.",
"""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import auth, users, progress, learning
from app.api.signs import router as signs_router
from app.api import predict as predict_router
from app.api import translate as translate_router
from app.api.routes import translate_sentence
from app.api.routes import text_to_sign
from app.services.sign_predictor import load_predictor
from app.services.translation_service import warm_up
from app.api.routes import chat
from app.api.routes import admin
from app.api.routes import admin_users


app = FastAPI(
    title=settings.app_name,
    debug=settings.debug,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(progress.router)
app.include_router(signs_router)
app.include_router(predict_router.router)
app.include_router(learning.router)
app.include_router(translate_router.router)
app.include_router(translate_sentence.router)
app.include_router(text_to_sign.router)
app.include_router(chat.router)
app.include_router(admin.router)
app.include_router(admin_users.router)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "ml_assets", "ursignai_attention_best_model.h5")
LABEL_MAP_PATH = os.path.join(os.path.dirname(__file__), "ml_assets", "label_map.json")


@app.on_event("startup")
def startup_event():
    load_predictor(MODEL_PATH, LABEL_MAP_PATH)
    warm_up()


@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name}


@app.get("/")
def root():
    return {
        "app": settings.app_name,
        "env": settings.app_env,
        "status": "Module 1 — auth + user + progress routes wired in. Module 2 — signs dictionary routes wired in. Module 3 — sign prediction route wired in. Module 4 — learning routes wired in. Module 5 — sign-to-voice translate route wired in. Module 6 — text-to-sign video retrieval route wired in.",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=settings.debug)