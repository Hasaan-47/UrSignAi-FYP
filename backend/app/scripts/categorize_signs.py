"""
UrSignAI - Module 2: Assign categories to existing signs in Supabase.
Run this once after upload_signs.py has already populated the `signs` table.

HOW TO USE:
1. Fill in SUPABASE_URL and SUPABASE_KEY below (same secret key as before).
2. Run:  python app/scripts/categorize_signs.py
"""

import sys
import os

# Allow running this script directly (python app/scripts/categorize_signs.py)
sys.path.append(os.getcwd())

from app.core.supabase_client import supabase_admin as supabase

CATEGORY_MAP = {
    "Numbers": [
        "100", "20", "30", "40", "50", "60", "70", "80", "90",
        "one", "two", "three", "four", "five", "seven", "eight", "nine",
        "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
        "seventeen", "eighteen", "nineteen",
        "first", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth",
        "one_million", "one_thousand",
    ],
    "Colors": ["black", "blue", "green", "red", "white", "yellow"],
    "Greetings & Courtesy": [
        "hello", "goodbye", "good_morning", "good_afternoon", "good_evening",
        "good_night", "welcome", "please", "thank_you", "excuse_me",
        "congratulations", "happy_new_year", "may_allah_reward_you",
        "see_you_later", "ill_see_you_later", "walaikum_as_salaam",
        "have_a_good_day", "welldone",
    ],
    "Family": ["mother", "father", "brother", "sister", "baby"],
    "Food & Fruits": ["apple", "banana", "mango", "guava", "watermelon", "drink", "cook", "bake", "water"],
    "Feelings & States": [
        "happy", "sad", "excited", "tired", "glad", "crazy", "fearful",
        "sick", "healthy", "headache", "fever", "stiff", "careful",
        "dangerous", "peaceful",
    ],
    "Common Phrases": [
        "are_you_hungry", "can_i_help_you", "how_can_i_help_you",
        "how_do_i_get_there", "how_much", "my_name_is", "i_am_a_student",
        "i_am_learning_sign_language", "have_you_eaten",
        "donttouch", "ihaveacomplaint", "yes",
    ],
    "Actions & Verbs": [
        "go", "go_away", "come", "buy", "ask", "cry", "dance", "run", "sit",
        "stand", "walk", "work", "write", "read", "speak", "talk", "think",
        "know", "learn", "study", "understand", "need", "want", "give",
        "take", "make", "pay", "find", "forget", "call", "help", "attend",
        "avoid", "apply", "appear", "agree", "answer", "cut", "like", "love", "pray",
        "arrival", "bring",
    ],
    "Descriptors": [
        "absolutely", "alert", "all", "any", "anything", "both", "cheap",
        "decent", "each", "everybody", "everything", "few", "fantastic",
        "foreign", "intelligent", "interesting", "late", "less", "more",
        "most", "new", "old", "noisy", "nothing", "ready", "secure",
        "single", "smart", "heavy", "some", "something",
        "bald", "beard", "dumb", "extreme", "far", "good", "left_hand", "quick",
    ],
    "Pronouns & Connectors": [
        "mine", "our", "us", "we", "them", "theirs", "this", "with_whom",
        "who", "whose", "what", "how", "be", "you", "yours", "also",
    ],
    "People & Places": ["doctor", "hospital", "school", "teacher", "student", "beach", "bridge", "garden"],
    "Objects": [
        "money", "aircrash", "airplane", "atm", "bed", "bench", "bicycle",
        "bulb", "cartoon", "cupboard", "door", "facelotion", "fan",
        "lifejacket", "mobile_phone", "nailcutter", "policecar", "razor",
        "shampoo", "sunglasses", "tissue", "umbrella",
    ],
    "Animals": ["beak", "bear", "chimpanzee", "cow", "crow", "deer", "dog", "elephant", "peacock"],
}


def main():
    total_updated = 0
    total_missing = 0

    # Build a flat lookup: word -> category
    word_to_category = {}
    for category, words in CATEGORY_MAP.items():
        for w in words:
            word_to_category[w] = category

    # Fetch all signs
    all_signs = supabase.table("signs").select("id, word").execute().data
    print(f"Found {len(all_signs)} signs in the database.\n")

    for sign in all_signs:
        word = sign["word"]
        category = word_to_category.get(word)

        if category is None:
            print(f"NO CATEGORY - '{word}' (left as-is)")
            total_missing += 1
            continue

        supabase.table("signs").update({"category": category}).eq("id", sign["id"]).execute()
        print(f"OK - '{word}' -> {category}")
        total_updated += 1

    print(f"\nDone. Updated: {total_updated}, Uncategorized: {total_missing}")


if __name__ == "__main__":
    main()