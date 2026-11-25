from typing import List, Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.sentence_service import build_sentence

router = APIRouter(prefix="/api/translate", tags=["translate"])

MAX_WORDS = 15


class SentenceWord(BaseModel):
    word: str = Field(max_length=40)
    urdu: str = Field(max_length=60)
    english: str = Field(max_length=60)


class SentenceRequest(BaseModel):
    words: List[SentenceWord]


class SentenceResponse(BaseModel):
    urdu: str
    english: str
    source: Literal["gemini", "fallback"]
    reason: Optional[str] = None
    latency_ms: int


@router.post("/sentence", response_model=SentenceResponse)
def sentence(req: SentenceRequest):
    # plain `def` on purpose: FastAPI runs it in a threadpool, so the blocking Gemini call
    # does not freeze the event loop.
    if not req.words:
        raise HTTPException(status_code=400, detail="words must not be empty")
    if len(req.words) > MAX_WORDS:
        raise HTTPException(status_code=400, detail=f"at most {MAX_WORDS} words allowed")
    items = [w.model_dump() if hasattr(w, "model_dump") else w.dict() for w in req.words]
    return build_sentence(items)
