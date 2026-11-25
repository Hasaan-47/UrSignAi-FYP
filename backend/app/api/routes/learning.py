from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.models.learning import AttemptRequest, AttemptResponse, RecommendationsResponse
from app.services import learning_service

router = APIRouter(prefix="/api/learning", tags=["learning"])


import traceback

@router.get("/levels")
def get_levels(current_user=Depends(get_current_user)):
    try:
        return learning_service.get_levels_with_progress(current_user.id)
    except Exception as e:
        traceback.print_exc()  # yeh line add karo — poora error terminal mein print karegi
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/attempt", response_model=AttemptResponse)
def log_attempt(payload: AttemptRequest, current_user=Depends(get_current_user)):
    try:
        result = learning_service.log_attempt(
            user_id=current_user.id,
            sign_id=str(payload.sign_id),
            predicted_word=payload.predicted_word,
            confidence=payload.confidence,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recommendations", response_model=RecommendationsResponse)
def get_recommendations(current_user=Depends(get_current_user)):
    try:
        return learning_service.get_recommendations(current_user.id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))