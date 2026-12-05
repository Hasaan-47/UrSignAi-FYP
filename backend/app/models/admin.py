"""
Pydantic response models for admin dashboard endpoints (/api/admin/*).
"""
from typing import Optional

from pydantic import BaseModel, Field


class UserStats(BaseModel):
    total: int
    students: int
    admins: int
    active: int
    inactive: int
    new_last_7_days: int


class SignStats(BaseModel):
    total: int
    learning_eligible: int
    verified_tested: int
    by_category: dict[str, int]


class FailedSign(BaseModel):
    sign_id: str
    label: str
    failed_attempts: int
    total_attempts: int
    failure_rate_percent: float


class LearningStats(BaseModel):
    total_levels: int
    total_attempts: int
    attempts_last_7_days: int
    active_learners_last_7_days: int
    most_failed_signs: list[FailedSign]


class AdminStats(BaseModel):
    users: UserStats
    signs: SignStats
    learning: LearningStats
    generated_at: str


class AdminSignOut(BaseModel):
    id: str
    word: str
    display_name: Optional[str] = None
    variant: int = 1
    video_url: Optional[str] = None
    category: Optional[str] = None
    urdu_word: Optional[str] = None
    transliteration: Optional[str] = None
    is_learning_eligible: bool = False
    is_verified_tested: bool = False
    created_at: Optional[str] = None


class AdminSignUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    category: Optional[str] = Field(None, max_length=80)
    urdu_word: Optional[str] = Field(None, max_length=120)
    transliteration: Optional[str] = Field(None, max_length=120)
    is_learning_eligible: Optional[bool] = None
    is_verified_tested: Optional[bool] = None
