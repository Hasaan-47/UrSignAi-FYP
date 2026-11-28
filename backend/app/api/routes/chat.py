"""
POST /api/chat — UrSignAI chatbot endpoint.

Requires a valid JWT (Bearer token) so the service can fetch the user's
personal progress when asked.
"""
from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.chat import ChatRequest, ChatResponse
from app.services.chat_service import chat_reply, user_id_of

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
def chat(body: ChatRequest, user=Depends(get_current_user)):
    """
    Accept a user message + optional history, return the assistant reply
    plus any matching sign video cards.
    """
    uid = user_id_of(user)
    # Convert Pydantic history items to plain dicts for the service
    history = [item.model_dump() for item in body.history]
    return chat_reply(uid, body.message, history)
