import re
from datetime import date, datetime, timedelta, timezone
from app.core.supabase_client import supabase_admin

GREEN_THRESHOLD = 80.0
AMBER_THRESHOLD = 50.0


def _norm(word) -> str:
    """'thank_you', 'Thank You', 'thankyou' sab ek jaise ban jate hain."""
    return re.sub(r"[^a-z0-9]", "", (word or "").lower())


def _sign_word(row: dict) -> str:
    return row.get("word") or row.get("title") or row.get("english_word") or ""


def get_levels_with_progress(user_id: str):
    levels = (
        supabase_admin.table("learning_levels")
        .select("*")
        .order("level_number")
        .execute()
        .data or []
    )

    # 1 query: saare levels ke saare signs
    all_sign_ids = list({sid for lv in levels for sid in (lv.get("sign_ids") or [])})
    sign_map = {}
    if all_sign_ids:
        rows = (
            supabase_admin.table("signs")
            .select("*")
            .in_("id", all_sign_ids)
            .execute()
            .data or []
        )
        sign_map = {r["id"]: r for r in rows}

    # 1 query: user ke saare attempts (naye pehle)
    attempts = (
        supabase_admin.table("practice_attempts")
        .select("sign_id,mastery_status,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
        .data or []
    )
    latest_status = {}
    mastered_once = set()
    for a in attempts:
        latest_status.setdefault(a["sign_id"], a["mastery_status"])
        if a["mastery_status"] == "mastered":
            mastered_once.add(a["sign_id"])

    result = []
    previous_completed = True  # Level 1 hamesha unlocked
    for level in levels:
        signs = []
        for sid in (level.get("sign_ids") or []):
            s = sign_map.get(sid)
            if not s:
                continue
            signs.append({
                "id": s["id"],
                "word": _sign_word(s),
                "video_url": s.get("video_url"),
                "mastery_status": latest_status.get(s["id"], "new"),
                "mastered_once": s["id"] in mastered_once,
            })

        # Level tab complete jab har sign kabhi na kabhi mastered ho chuka ho
        # (baad mein ek kharab attempt se level dobara lock nahi hoga)
        completed = bool(signs) and all(s["mastered_once"] for s in signs)

        if not previous_completed:
            status = "locked"
        elif completed:
            status = "completed"
        else:
            status = "in_progress"
        previous_completed = completed

        result.append({
            "id": level["id"],
            "level_number": level["level_number"],
            "title": level["title"],
            "description": level.get("description"),
            "status": status,
            "signs": signs,
        })
    return result


def _calculate_next_review(mastery_status: str):
    now = datetime.now(timezone.utc)
    if mastery_status == "mastered":
        return now + timedelta(days=4)
    if mastery_status == "decaying":
        return now + timedelta(days=1)
    return None


def _is_review_due(next_review_str: str) -> bool:
    """Safely check if a timestamp is due for review using UTC."""
    if not next_review_str:
        return False
    try:
        dt = datetime.fromisoformat(next_review_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt <= datetime.now(timezone.utc)
    except Exception:
        return False


def _update_streak(user_id: str):
    """Har practice attempt ko 'aaj practice hui' maana jata hai."""
    rows = (
        supabase_admin.table("user_progress")
        .select("*")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
        .data or []
    )
    if not rows:
        return
    p = rows[0]

    today = date.today()
    last = p.get("last_activity_date")
    streak = p.get("current_streak") or 0

    if last is None:
        streak = 1
    else:
        gap = (today - date.fromisoformat(str(last)[:10])).days
        if gap == 0:
            streak = max(streak, 1)
        elif gap == 1:
            streak += 1
        else:
            streak = 1

    supabase_admin.table("user_progress").update({
        "current_streak": streak,
        "longest_streak": max(p.get("longest_streak") or 0, streak),
        "last_activity_date": today.isoformat(),
        "total_practice_sessions": (p.get("total_practice_sessions") or 0) + 1,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }).eq("user_id", user_id).execute()


def log_attempt(user_id: str, sign_id: str, predicted_word: str, confidence: float):
    # confidence yahan 0-100 scale mein aata hai (mobile 0-1 ko x100 karke bhejta hai)
    sign_rows = (
        supabase_admin.table("signs")
        .select("*")
        .eq("id", sign_id)
        .limit(1)
        .execute()
        .data or []
    )
    if not sign_rows:
        raise ValueError("Sign not found")

    target_word = _sign_word(sign_rows[0])
    word_matches = _norm(predicted_word) == _norm(target_word)

    is_correct = word_matches and confidence >= GREEN_THRESHOLD

    if not word_matches or confidence < 70.0:
        mastery_status = "weak"
    elif confidence >= 85.0:
        mastery_status = "mastered"
    else:
        mastery_status = "decaying"

    next_review = _calculate_next_review(mastery_status)

    supabase_admin.table("practice_attempts").insert({
        "user_id": user_id,
        "sign_id": sign_id,
        "predicted_word": predicted_word,
        "confidence": confidence,
        "is_correct": is_correct,
        "mastery_status": mastery_status,
        "next_review_at": next_review.isoformat() if next_review else None,
    }).execute()

    try:
        _update_streak(user_id)
    except Exception as e:
        print(f"streak update failed: {e}")  # streak ki wajah se attempt save rukna nahi chahiye

    xp = 10 if is_correct else 0
    if is_correct:
        feedback = "Great job! Sign recognized."
    elif not word_matches:
        feedback = "We saw a different sign. Watch the video again and give it another go."
    else:
        feedback = "Close! Keep your hands steady and fully inside the frame, then try again."

    return {
        "is_correct": is_correct,
        "mastery_status": mastery_status,
        "xp_awarded": xp,
        "next_review_at": next_review.isoformat() if next_review else None,
        "feedback": feedback,
    }


def get_recommendations(user_id: str, limit: int = 7):
    attempts = (
        supabase_admin.table("practice_attempts")
        .select("sign_id,confidence,mastery_status,next_review_at,created_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
        .data or []
    )

    latest_per_sign = {}
    for a in attempts:
        if a["sign_id"] not in latest_per_sign:
            latest_per_sign[a["sign_id"]] = a

    weak_ids = [sid for sid, a in latest_per_sign.items() if a.get("mastery_status") == "weak"]

    due_ids = [
        sid for sid, a in latest_per_sign.items()
        if a.get("mastery_status") in ("mastered", "decaying")
        and _is_review_due(a.get("next_review_at"))
    ]

    def _fetch_words(ids, reason):
        if not ids:
            return []
        rows = (
            supabase_admin.table("signs")
            .select("*")
            .in_("id", ids)
            .execute()
            .data or []
        )
        return [
            {
                "sign_id": r["id"],
                "word": _sign_word(r),
                "confidence": latest_per_sign[r["id"]]["confidence"],
                "reason": reason,
            }
            for r in rows
        ]

    return {
        "weak_signs": _fetch_words(weak_ids, "weak")[:limit],
        "due_for_review": _fetch_words(due_ids, "due_for_review")[:limit],
    }