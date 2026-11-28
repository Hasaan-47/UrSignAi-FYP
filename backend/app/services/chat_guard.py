"""
Module 7b — Chat guardrails (Gemini tak message pohanchne se PEHLE).

3 checks:
  1. Length cap  : 300 characters se lamba message reject.
  2. Rate limit  : ek user 60 second mein max 8 messages (in-memory, simple).
  3. Injection   : "ignore previous instructions" jaise prompt-attack patterns reject.
Teeno fail hon to Gemini ko call hi nahi jati (paisa + risk dono bachta hai).
"""
import re
import threading
import time
from collections import defaultdict, deque
from typing import Dict, Optional

MAX_CHARS = 300
RATE_LIMIT = 8
RATE_WINDOW_S = 60

_CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")

_INJECTION = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"ignore (all |any |the )?(previous|prior|above|earlier) (instructions|rules|prompts?)",
        r"disregard (all |any |the )?(previous|prior|above|earlier)",
        r"forget (all |your |the )?(previous |prior )?(instructions|rules)",
        r"(reveal|show|print|tell me|repeat) (me )?(your |the )?(system|hidden|initial) (prompt|instructions?)",
        r"system prompt",
        r"you are now",
        r"act as (a |an )?(different|new|unrestricted)",
        r"developer mode",
        r"jailbreak",
        r"\bDAN\b",
        r"pichli (saari )?(instructions|hidayat)",
        r"instructions? (ignore|bhool)",
    ]
]

_hits: Dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()


def clean_message(message: str) -> str:
    """Control characters hatao aur whitespace collapse karo."""
    return " ".join(_CONTROL.sub(" ", str(message or "")).split())


def _reply(code: str, en: str, ur: str) -> Dict[str, str]:
    return {"code": code, "answer": f"{en}\n{ur}"}


def check(user_id: str, message: str) -> Optional[Dict[str, str]]:
    """None = sab theek. Warna {"code","answer"} jo seedha user ko dikhana hai."""
    msg = clean_message(message)

    if not msg:
        return _reply("empty", "Please type a question.", "براہ کرم اپنا سوال لکھیں۔")

    if len(msg) > MAX_CHARS:
        return _reply(
            "too_long",
            f"Please keep your question under {MAX_CHARS} characters.",
            f"براہ کرم سوال {MAX_CHARS} حروف سے کم رکھیں۔",
        )

    if any(p.search(msg) for p in _INJECTION):
        return _reply(
            "injection",
            "I can only help with PSL signs, levels and your learning progress.",
            "میں صرف PSL سائنز، لیولز اور آپ کی لرننگ پروگریس میں مدد کر سکتا ہوں۔",
        )

    now = time.time()
    with _lock:
        q = _hits[user_id]
        while q and now - q[0] > RATE_WINDOW_S:
            q.popleft()
        if len(q) >= RATE_LIMIT:
            return _reply(
                "rate_limited",
                "You are sending messages too fast. Please wait a minute.",
                "آپ بہت تیزی سے پیغامات بھیج رہے ہیں۔ براہ کرم ایک منٹ انتظار کریں۔",
            )
        q.append(now)
    return None