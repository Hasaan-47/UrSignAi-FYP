from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.text_to_sign import TextToSignRequest, TextToSignResponse
from app.services import text_to_sign_service

router = APIRouter(prefix="/api/text-to-sign", tags=["Text to Sign"])


@router.post("", response_model=TextToSignResponse)
def convert_text_to_sign(
    body: TextToSignRequest,
    user=Depends(get_current_user),
):
    return text_to_sign_service.text_to_sign(body.text)


@router.post("/refresh-index")
def refresh_index(user=Depends(get_current_user)):
    """Naye signs upload karne ke baad dictionary cache reload karne ke liye."""
    return {"indexed_keywords": text_to_sign_service.refresh_index()}