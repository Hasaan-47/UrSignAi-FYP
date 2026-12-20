"""
Module 5d — Sentence builder (REST version, no extra SDK).

Takes the words recognised by the BiLSTM (text only) and asks Gemini to join them
into ONE short natural Urdu + English sentence. Gemini never sees video/images.
If Gemini is missing / slow / returns garbage, we fall back to a plain join so the
feature never breaks.

Uses plain HTTPS via `requests` (already installed) so no new dependency can
disturb tensorflow / mediapipe / supabase versions.
"""

import json
import os
import re
import time
from typing import Dict, List

import requests

try:
    from dotenv import load_dotenv

    load_dotenv()
except Exception:  # dotenv is optional at runtime
    pass

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
GEMINI_TIMEOUT_S = 15
URDU_SCRIPT = re.compile(r"[\u0600-\u06FF]")
MAX_TEXT_LEN = 250

PROMPT = """You are an expert Pakistan Sign Language (PSL) to spoken Urdu and English sentence interpreter.
In PSL, signers sign key content words (glosses) without small grammar words or helper pronouns/verbs.
A deaf user signed these words in order:
{numbered}
Each line shows: English meaning | Urdu word.

Task: Combine these signed words into ONE natural, fluent, grammatically complete spoken sentence in Urdu script AND its matching English translation.

Rules:
- Always form a smooth, natural conversational sentence (NOT a choppy word-by-word list).
- You SHOULD add natural implied pronouns, connecting words, and helper verbs (e.g., I, we, you, it, am, is, are, be, please, stay, میں، ہم، آپ، یہ، ہے، ہوں، رہیں، کریں) so it sounds like real spoken Urdu and English.
- Keep the exact core meaning of ALL signed words — do NOT invent unrelated people, places, or topics.
- Examples:
  * [yes, ready] -> {{"urdu": "جی ہاں، میں تیار ہوں۔", "english": "Yes, I am ready."}}
  * [alert, careful] -> {{"urdu": "چوکس اور محتاط رہیں۔", "english": "Stay alert and be careful."}}
  * [quick, late] -> {{"urdu": "جلدی کریں، ہمیں دیر ہو رہی ہے۔", "english": "Please hurry, we are getting late."}}
  * [water, bring] -> {{"urdu": "براہ کرم پانی لے آئیں۔", "english": "Please bring some water."}}
- Keep it concise (under 18 words). Urdu MUST be in proper Urdu script (not Roman Urdu).
- Never refuse and never explain. Reply ONLY with a JSON object: {{"urdu": "...", "english": "..."}}
"""


def _clean(text: str) -> str:
    """Collapse whitespace/newlines so a word can never inject extra prompt lines."""
    return " ".join(str(text).split())


def plain_join(words: List[Dict[str, str]]) -> Dict[str, str]:
    return {
        "urdu": " ".join(w["urdu"] for w in words),
        "english": " ".join(w["english"] for w in words),
    }


def _call_gemini(prompt: str, api_key: str, model: str) -> str:
    """One HTTPS call to the Gemini REST API. The key goes in a header, never in the URL."""
    model = model.replace("models/", "").strip()
    response = requests.post(
        GEMINI_URL.format(model=model),
        headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
        json={
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "responseMimeType": "application/json",
            },
        },
        timeout=GEMINI_TIMEOUT_S,
    )
    response.raise_for_status()
    data = response.json()
    parts = data["candidates"][0]["content"]["parts"]
    return "".join(p.get("text", "") for p in parts if not p.get("thought"))


def _parse(text: str):
    t = (text or "").strip()
    if t.startswith("```"):
        t = re.sub(r"^```(?:json)?|```$", "", t, flags=re.MULTILINE).strip()
    try:
        data = json.loads(t)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", t, flags=re.DOTALL)
        if not m:
            raise
        data = json.loads(m.group(0))
    if isinstance(data, list) and data:
        data = data[0]
    urdu = _clean(data.get("urdu", ""))
    english = _clean(data.get("english", ""))
    return urdu, english


def _valid(urdu: str, english: str) -> bool:
    return (
        bool(urdu)
        and bool(english)
        and bool(URDU_SCRIPT.search(urdu))
        and len(urdu) <= MAX_TEXT_LEN
        and len(english) <= MAX_TEXT_LEN
    )


def build_sentence(words: List[Dict[str, str]]) -> Dict[str, object]:
    """
    words: [{"word": "...", "urdu": "...", "english": "..."}, ...]  (signing order)
    Returns: {"urdu", "english", "source": "gemini"|"fallback", "reason": str|None, "latency_ms": int}
    """
    start = time.perf_counter()
    words = [
        {"word": _clean(w["word"]), "urdu": _clean(w["urdu"]), "english": _clean(w["english"])}
        for w in words
    ]

    def done(payload: Dict[str, str], source: str, reason):
        ms = int((time.perf_counter() - start) * 1000)
        print(f"TIMING sentence source={source} reason={reason} ms={ms} words={len(words)}", flush=True)
        return {**payload, "source": source, "reason": reason, "latency_ms": ms}

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return done(plain_join(words), "fallback", "no_api_key")

    numbered = "\n".join(f"{i + 1}. {w['english']} | {w['urdu']}" for i, w in enumerate(words))
    prompt = PROMPT.format(numbered=numbered)

    try:
        text = _call_gemini(prompt, api_key, os.getenv("GEMINI_MODEL", "gemini-2.5-flash"))
        urdu, english = _parse(text)
        if _valid(urdu, english):
            return done({"urdu": urdu, "english": english}, "gemini", None)
        return done(plain_join(words), "fallback", "invalid_output")
    except requests.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else "?"
        return done(plain_join(words), "fallback", f"gemini_http_{status}")
    except Exception as exc:  # timeout, network, bad JSON ...
        return done(plain_join(words), "fallback", f"gemini_error: {type(exc).__name__}")
