"""
Builds mobile/demo/data.json from data already in the repo, so demo mode
shows the real UrSignAI vocabulary without Supabase or the backend.

Run from the repo root:  python3 mobile/demo/build-demo-data.py
"""
import ast
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
APP = os.path.join(ROOT, "backend", "app")


def read_constant(path, name):
    """Read a top-level literal (dict/list) from a .py file without importing it."""
    tree = ast.parse(open(path, encoding="utf-8").read())
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(
            isinstance(t, ast.Name) and t.id == name for t in node.targets
        ):
            return ast.literal_eval(node.value)
    raise KeyError(f"{name} not found in {path}")


label_map = json.load(open(os.path.join(APP, "ml_assets", "label_map.json"), encoding="utf-8"))
category_map = read_constant(os.path.join(APP, "scripts", "categorize_signs.py"), "CATEGORY_MAP")
levels_src = read_constant(os.path.join(APP, "scripts", "seed_learning_levels.py"), "LEVELS")
knowledge = json.load(open(os.path.join(APP, "data", "psl_knowledge.json"), encoding="utf-8"))

word_to_cat = {w: cat for cat, words in category_map.items() for w in words}


def display(word):
    s = word.replace("_", " ").strip()
    return s[:1].upper() + s[1:]


signs = []
for word, idx in sorted(label_map.items(), key=lambda kv: kv[1]):
    signs.append(
        {
            "id": f"sign-{idx}",
            "word": word,
            "display_name": display(word),
            "variant": 1,
            "video_url": "",
            "category": word_to_cat.get(word, "Other"),
            "urdu_word": None,
            "transliteration": None,
            "created_at": "2026-01-01T00:00:00Z",
        }
    )

by_word = {s["word"]: s for s in signs}

levels = []
for level_number, title, words in levels_src:
    ids = [by_word[w]["id"] for w in words if w in by_word]
    if ids:
        levels.append({"level_number": level_number, "title": title, "sign_ids": ids})

out = {
    "signs": signs,
    "levels": levels,
    "knowledge": [
        {"id": k["id"], "title": k["title"], "keywords": k["keywords"], "text_en": k["text_en"]}
        for k in knowledge
    ],
}

dest = os.path.join(os.path.dirname(__file__), "data.json")
with open(dest, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print(f"wrote {dest}: {len(signs)} signs, {len(levels)} levels, {len(knowledge)} knowledge entries")
