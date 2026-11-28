"""
Pydantic models for the /api/chat endpoint.

Request:  { message: str, history: [{role, text}, ...] }
Response: { reply, attached_signs, sources, suggested_prompts, latency_ms }
"""
from typing import List, Optional

from pydantic import BaseModel, Field


class ChatHistoryItem(BaseModel):
    """One message in the conversation history sent from the mobile app."""
    role: str   # "user" or "assistant"
    text: str


class ChatRequest(BaseModel):
    # 300 char limit is enforced inside chat_service (friendly reply, not 422).
    # We allow 2000 here so the route never rejects before the service can explain.
    message: str = Field(..., min_length=1, max_length=2000)
    # Last few messages so Gemini has follow-up context (optional — empty list = fresh chat)
    history: List[ChatHistoryItem] = []


class SignCard(BaseModel):
    """One PSL sign video card returned with the chat reply."""
    sign_id: str
    word: Optional[str] = None
    display_name: Optional[str] = None
    urdu_word: Optional[str] = None
    transliteration: Optional[str] = None
    category: Optional[str] = None
    video_url: Optional[str] = None   # always from DB, never Gemini-generated


class ChatResponse(BaseModel):
    reply: str                                 # Gemini's text reply
    attached_signs: List[SignCard] = []        # sign video cards (may be empty)
    sources: List[str] = []                    # e.g. ["find_signs", "gemini"]
    suggested_prompts: List[str] = []          # follow-up chips shown in UI
    latency_ms: int = 0
