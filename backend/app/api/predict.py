from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.sign_predictor import get_predictor
from app.models.prediction import PredictionResponse

router = APIRouter(prefix="/api/predict", tags=["prediction"])

# Keep this in sync with what your mobile app actually records.
ALLOWED_CONTENT_TYPES = {"video/mp4", "video/quicktime", "video/x-msvideo"}
MAX_VIDEO_SIZE_MB = 25


@router.post("/video", response_model=PredictionResponse)
async def predict_video(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type: {file.content_type}. "
            f"Expected one of {ALLOWED_CONTENT_TYPES}.",
        )

    video_bytes = await file.read()

    size_mb = len(video_bytes) / (1024 * 1024)
    if size_mb > MAX_VIDEO_SIZE_MB:
        raise HTTPException(
            status_code=413,
            detail=f"Video too large ({size_mb:.1f} MB). Max is {MAX_VIDEO_SIZE_MB} MB.",
        )

    if len(video_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    try:
        predictor = get_predictor()
        result = predictor.predict_from_video_bytes(video_bytes)
    except RuntimeError as e:
        # Predictor not loaded — a startup/config bug, not a client error
        raise HTTPException(status_code=503, detail=str(e))
    except ValueError as e:
        # e.g. unreadable/corrupt video
        raise HTTPException(status_code=400, detail=str(e))

    return PredictionResponse(**result)