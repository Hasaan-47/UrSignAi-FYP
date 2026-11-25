import logging

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.models.translate import TranslateClipResponse, VocabSummary
from app.services import translation_service as ts

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/api/translate", tags=["translate"])

# predict.py wale hi content types (mobile ka Module 3 upload inhi se chal raha hai)
ALLOWED_CONTENT_TYPES = {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
}
MAX_VIDEO_SIZE_MB = 25


@router.post("/clip", response_model=TranslateClipResponse)
def translate_clip(file: UploadFile = File(...)):
    suffix = ALLOWED_CONTENT_TYPES.get(file.content_type)
    if suffix is None:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type: {file.content_type}. "
                   f"Expected one of {list(ALLOWED_CONTENT_TYPES)}.",
        )

    video_bytes = file.file.read()

    if len(video_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    size_mb = len(video_bytes) / (1024 * 1024)
    if size_mb > MAX_VIDEO_SIZE_MB:
        raise HTTPException(
            status_code=413,
            detail=f"Video too large ({size_mb:.1f} MB). Max is {MAX_VIDEO_SIZE_MB} MB.",
        )

    try:
        result = ts.translate_clip(video_bytes, suffix)
    except RuntimeError as e:
        # predictor load nahi hua: startup/config masla
        raise HTTPException(status_code=503, detail=str(e))
    except ValueError as e:
        # corrupt / unreadable video
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        logger.exception("[translate] unexpected failure")
        raise HTTPException(status_code=500, detail="Translation failed on the server.")

    return TranslateClipResponse(**result)


@router.get("/vocab", response_model=VocabSummary)
def get_vocab_summary():
    """Debug/proof: kaun se words abhi enabled hain."""
    return VocabSummary(**ts.vocab_summary())


@router.post("/vocab/reload", response_model=VocabSummary)
def reload_vocab():
    """DB mein enabled flip karne ke baad server restart ke baghair vocab refresh."""
    ts.reload_vocab()
    return VocabSummary(**ts.vocab_summary())