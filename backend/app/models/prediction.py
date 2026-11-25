from typing import List, Optional
from pydantic import BaseModel


class WordConfidence(BaseModel):
    word: str
    confidence: float


class PredictionResponse(BaseModel):
    predicted_word: str
    confidence: float
    feedback_band: str  # "green" | "amber" | "red"
    top3: List[WordConfidence]
    message: Optional[str] = None
