from typing import Dict, List, Optional

from pydantic import BaseModel


class Top3Item(BaseModel):
    word: str
    confidence: float
    in_vocab: bool


class TranslateClipResponse(BaseModel):
    status: str                       # "ok" | "no_hands" | "unclear"
    message: str                      # user ko dikhane wala message
    word: Optional[str] = None
    urdu: Optional[str] = None
    english: Optional[str] = None
    confidence: float = 0.0
    level: Optional[str] = None       # "green" | "amber" (sirf status == "ok" par)
    reason: Optional[str] = None      # "no_hands" | "low_confidence" | "not_in_vocab"
    hand_frame_ratio: float = 0.0     # 60 frames mein se kitni mein hath mila
    inference_ms: int = 0             # server-side total time
    top3: List[Top3Item] = []


class VocabSummary(BaseModel):
    total_enabled: int
    by_source: Dict[str, int]
    words: List[str]