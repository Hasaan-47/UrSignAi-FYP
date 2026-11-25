from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime


class Sign(BaseModel):
    id: UUID
    word: str
    display_name: str
    variant: int
    video_url: str
    category: Optional[str] = None
    urdu_word: Optional[str] = None
    transliteration: Optional[str] = None
    created_at: datetime