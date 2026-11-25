"""
UrSignAI - Module 4: Seed the learning_levels table with the 15-level curriculum.
Run this once, after signs are categorized and is_learning_eligible is set.

HOW TO USE:
  python app/scripts/seed_learning_levels.py
"""

import sys
import os

sys.path.append(os.getcwd())
from app.core.supabase_client import supabase_admin as supabase

# ---------- Level Curriculum Definition ----------
# Each level: (level_number, title, [words in order])

LEVELS = [
    (1, "Level 1: Greetings & Courtesy", ["hello", "goodbye", "thank_you", "excuse_me", "good_morning"]),
    (2, "Level 2: Greetings & Courtesy (Part 2)", ["have_a_good_day", "welldone", "yes", "you", "we"]),
    (3, "Level 3: Animals", ["dog", "cow", "elephant", "bear", "deer"]),
    (4, "Level 4: Animals (Part 2)", ["chimpanzee", "crow", "peacock", "beak", "mine"]),
    (5, "Level 5: Descriptors", ["smart", "ready", "new", "quick", "careful"]),
    (6, "Level 6: Descriptors (Part 2)", ["fantastic", "interesting", "healthy", "secure", "dumb"]),
    (7, "Level 7: Descriptors (Part 3)", ["absolutely", "alert", "both", "cheap", "decent"]),
    (8, "Level 8: Descriptors (Part 4)", ["crazy", "foreign", "late", "less", "noisy"]),
    (9, "Level 9: Descriptors (Part 5)", ["far", "good", "bald", "left_hand", "also"]),
    (10, "Level 10: Everyday Objects", ["mobile_phone", "umbrella", "sunglasses", "bicycle", "door"]),
    (11, "Level 11: Everyday Objects (Part 2)", ["tissue", "fan", "bed", "bench", "bulb"]),
    (12, "Level 12: Everyday Objects (Part 3)", ["cupboard", "shampoo", "razor", "nailcutter", "facelotion"]),
    (13, "Level 13: Everyday Objects (Part 4)", ["lifejacket", "policecar", "airplane", "aircrash", "cartoon"]),
    (14, "Level 14: Objects & Places", ["atm", "bridge", "beach", "garden", "water"]),
    (15, "Level 15: Common Phrases & Feelings", ["donttouch", "ihaveacomplaint", "excited", "peaceful"]),
]


def main():
    # 1. Fetch all eligible signs with their IDs
    signs = supabase.table("signs").select("id, word, is_learning_eligible").eq(
        "is_learning_eligible", True
    ).execute().data

    word_to_id = {s["word"]: s["id"] for s in signs}
    print(f"Found {len(word_to_id)} eligible signs in the database.\n")

    inserted = 0
    skipped_words = []

    for level_number, title, words in LEVELS:
        sign_ids = []
        for w in words:
            sid = word_to_id.get(w)
            if sid:
                sign_ids.append(sid)
            else:
                skipped_words.append(w)

        if not sign_ids:
            print(f"SKIP - Level {level_number} ({title}) — no matching signs found")
            continue

        # Upsert so re-running this script updates existing levels instead of duplicating
        supabase.table("learning_levels").upsert(
            {
                "level_number": level_number,
                "title": title,
                "description": f"Practice {len(sign_ids)} signs in this level.",
                "sign_ids": sign_ids,
            },
            on_conflict="level_number",
        ).execute()

        print(f"OK   - Level {level_number}: '{title}' -> {len(sign_ids)} signs")
        inserted += 1

    print(f"\nDone. Levels created/updated: {inserted}")
    if skipped_words:
        print(f"Words not found in eligible signs (check spelling): {skipped_words}")


if __name__ == "__main__":
    main()