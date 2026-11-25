from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID


class LevelResponse(BaseModel):
    id: UUID
    level_number: int
    title: str
    description: Optional[str] = None
    status: str  # locked / in_progress / completed
    signs: List[dict]  # [{id, word, video_url, mastery_status}]


class AttemptRequest(BaseModel):
    sign_id: UUID
    predicted_word: str
    confidence: float


class AttemptResponse(BaseModel):
    is_correct: bool
    mastery_status: str
    xp_awarded: int
    next_review_at: Optional[datetime] = None
    feedback: str


class RecommendationItem(BaseModel):
    sign_id: UUID
    word: str
    confidence: float
    reason: str


class RecommendationsResponse(BaseModel):
    weak_signs: List[RecommendationItem]
    due_for_review: List[RecommendationItem]