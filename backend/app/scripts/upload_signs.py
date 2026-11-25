"""
UrSignAI - Module 2: Upload sign videos to Supabase Storage
and populate the `signs` table.

HOW TO USE:
1. Install dependency:  pip install supabase
2. Fill in SUPABASE_URL, SUPABASE_KEY, VIDEOS_FOLDER below (already filled in for you).
3. Run:  python upload_signs.py
4. Watch the terminal — it will print progress for each file.
"""

import os
import re
import sys
sys.path.append(os.getcwd())
from app.core.supabase_client import supabase_admin as supabase

# ---------- CONFIG (already filled in) ----------

VIDEOS_FOLDER = r"D:\FYP antigravuty\psl-sign-language-dataset\downloaded_missing_videos"
BUCKET_NAME = "sign-videos"
# --------------------------------------------------

def fix_filename(filename: str) -> str:
    """Fix known naming inconsistencies before processing."""
    return filename.replace("walaikum-as-salaam", "walaikum_as_salaam")


def parse_filename(filename: str):
    """
    'good_morning_1.mp4' -> word='good_morning', variant=1, display_name='Good Morning'
    """
    name_without_ext = os.path.splitext(filename)[0]  # good_morning_1
    match = re.match(r"^(.*)_(\d+)$", name_without_ext)
    if not match:
        # fallback: no trailing _N pattern found
        word = name_without_ext
        variant = 1
    else:
        word = match.group(1)
        variant = int(match.group(2))

    display_name = word.replace("_", " ").title()
    return word, variant, display_name


def main():
    if not os.path.isdir(VIDEOS_FOLDER):
        print(f"ERROR: Folder not found: {VIDEOS_FOLDER}")
        return

    files = [f for f in os.listdir(VIDEOS_FOLDER) if f.lower().endswith(".mp4")]
    print(f"Found {len(files)} video files.\n")

    success_count = 0
    fail_count = 0

    for original_filename in sorted(files):
        try:
            filename = fix_filename(original_filename)
            local_path = os.path.join(VIDEOS_FOLDER, original_filename)
            word, variant, display_name = parse_filename(filename)

            # 1. Upload to Supabase Storage
            with open(local_path, "rb") as f:
                file_bytes = f.read()

            storage_path = filename  # flat structure in bucket

            # upsert=true so re-running the script won't fail on duplicates
            supabase.storage.from_(BUCKET_NAME).upload(
                path=storage_path,
                file=file_bytes,
                file_options={"content-type": "video/mp4", "upsert": "true"},
            )

            # 2. Get public URL
            public_url = supabase.storage.from_(BUCKET_NAME).get_public_url(storage_path)

            # 3. Insert row into `signs` table
            supabase.table("signs").insert(
                {
                    "word": word,
                    "display_name": display_name,
                    "variant": variant,
                    "video_url": public_url,
                }
            ).execute()

            print(f"OK   - {filename}  ->  word='{word}', variant={variant}")
            success_count += 1

        except Exception as e:
            print(f"FAIL - {original_filename}  ->  {e}")
            fail_count += 1

    print(f"\nDone. Success: {success_count}, Failed: {fail_count}")


if __name__ == "__main__":
    main()