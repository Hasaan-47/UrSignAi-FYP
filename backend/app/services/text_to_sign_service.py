import re
from typing import Dict, List, Optional

from app.core.supabase_client import supabase
from app.models.text_to_sign import SignClip, TextToSignResponse

# Model ke dummy/calibration labels, dictionary me kabhi nahi aane chahiye
JUNK_WORDS = {"test2", "test_word", "s"}

# Ye words sirf tab "skip" hote hain jab dictionary me match na milay
FILLER_WORDS = {
    "is", "am", "are", "the", "a", "an", "to", "of",
    "hai", "hain", "ho", "tha", "thi", "ka", "ki", "ke",
}

MAX_PHRASE_WORDS = 3          # "thank you", "good morning", "how are you"
SIGN_BUCKET = "sign-videos"

_index: Optional[Dict[str, dict]] = None


def normalize(text: str) -> str:
    """Lowercase, punctuation hatao (Urdu ۔ ، bhi), underscores ko space banao."""
    text = text.lower().replace("_", " ")
    text = re.sub(r"[^\w\s]", " ", text, flags=re.UNICODE)
    return " ".join(text.split())


def _video_url(row: dict) -> Optional[str]:
    raw = row.get("video_url") or row.get("video_path") or row.get("url")
    if not raw:
        return None
    if str(raw).startswith("http"):
        return raw
    return supabase.storage.from_(SIGN_BUCKET).get_public_url(raw)


def _build_index(force: bool = False) -> Dict[str, dict]:
    """Dictionary ko memory me ek dafa load karo: keyword -> sign row."""
    global _index
    if _index is not None and not force:
        return _index

    rows = supabase.table("signs").select("*").execute().data or []
    # variant 1 / None pehle aaye, taake primary video choose ho
    rows.sort(key=lambda r: (r.get("variant") or 1))

    index: Dict[str, dict] = {}
    for row in rows:
        word = (row.get("word") or "").lower()
        if not word or word in JUNK_WORDS:
            continue
        keys = {
            normalize(word),
            normalize(row.get("display_name") or ""),
            normalize(row.get("urdu_word") or ""),
            normalize(row.get("transliteration") or ""),
        }
        for key in keys:
            if key and key not in index:      # pehla (primary) variant jeetay ga
                index[key] = row
    _index = index
    return index


def refresh_index() -> int:
    return len(_build_index(force=True))


def text_to_sign(text: str) -> TextToSignResponse:
    index = _build_index()
    tokens = normalize(text).split()

    clips: List[SignClip] = []
    unmatched: List[str] = []
    skipped: List[str] = []

    i = 0
    while i < len(tokens):
        matched = False
        # pehle sabse lamba phrase try karo (3 words), phir 2, phir 1
        for n in range(min(MAX_PHRASE_WORDS, len(tokens) - i), 0, -1):
            phrase = " ".join(tokens[i:i + n])
            row = index.get(phrase)
            if row:
                clips.append(SignClip(
                    position=len(clips) + 1,
                    matched_text=phrase,
                    sign_id=str(row["id"]),
                    word=row["word"],
                    display_name=row.get("display_name"),
                    urdu_word=row.get("urdu_word"),
                    transliteration=row.get("transliteration"),
                    video_url=_video_url(row),
                ))
                i += n
                matched = True
                break
        if not matched:
            (skipped if tokens[i] in FILLER_WORDS else unmatched).append(tokens[i])
            i += 1

    meaningful = len(clips) + len(unmatched)
    coverage = round(len(clips) / meaningful, 2) if meaningful else 0.0

    return TextToSignResponse(
        original_text=text,
        clips=clips,
        unmatched=unmatched,
        skipped=skipped,
        coverage=coverage,
    )