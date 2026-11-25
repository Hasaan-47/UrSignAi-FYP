from typing import List, Optional
from pydantic import BaseModel, Field


class TextToSignRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=300)


class SignClip(BaseModel):
    position: int                      # playback order (1, 2, 3...)
    matched_text: str                  # jo user ne likha (e.g. "good morning")
    sign_id: str
    word: str
    display_name: Optional[str] = None
    urdu_word: Optional[str] = None
    transliteration: Optional[str] = None
    video_url: Optional[str] = None


class TextToSignResponse(BaseModel):
    original_text: str
    clips: List[SignClip]              # in order jisme play hongi
    unmatched: List[str]               # words jinki video dictionary me nahi
    skipped: List[str]                 # filler words (is, the, hai...)
    coverage: float                    # matched words / meaningful words