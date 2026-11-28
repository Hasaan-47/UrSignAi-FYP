"""
Module 7a — Chat retrieval ("Light RAG with live database grounding": the R part).

"""
import difflib
import json
import re
import sys
import threading
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from app.core.supabase_client import supabase_admin

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CACHE_TTL_S = 300          # signs/levels 5 min cache (har message pe DB hit nahi)
FUZZY_CUTOFF = 0.86        # spelling-galti pakarne ki high similarity limit (0-1)
MAX_SIGNS = 3              # ek jawab mein max itne video cards
MAX_CATEGORY_SIGNS = 6


# ---------------------------------------------------------------- 1. normalize
_DIACRITICS = re.compile(r"[\u064B-\u065F\u0670]")           # zabar zer pesh etc.
_REPEAT = re.compile(r"([^\W\d_])\1{2,}")                    # shukriyaaaa -> shukriya
_CHAR_MAP = str.maketrans({
    "ي": "ی", "ى": "ی", "ك": "ک", "ه": "ہ", "ۃ": "ہ",        # Arabic -> Urdu letters
    **{c: str(i) for i, c in enumerate("٠١٢٣٤٥٦٧٨٩")},       # Arabic-Indic digits
    **{c: str(i) for i, c in enumerate("۰۱۲۳۴۵۶۷۸۹")},       # Urdu digits
})


def normalize(text) -> str:
    """Lowercase, Urdu letter/digit unify, punctuation hatao, extra spaces hatao."""
    t = str(text or "").lower()
    t = _DIACRITICS.sub("", t)
    t = t.translate(_CHAR_MAP)
    t = t.replace("_", " ").replace("-", " ")
    t = re.sub(r"[^\w\s]", " ", t)
    t = _REPEAT.sub(r"\1", t)
    return " ".join(t.split())


def _contains(text: str, phrase: str) -> bool:
    """Poora lafz/phrase match (andar ka tukda nahi): 'rang' 'orange' mein match nahi hoga."""
    return bool(phrase) and re.search(rf"(?<!\w){re.escape(phrase)}(?!\w)", text) is not None


def _norm_set(words: str) -> set:
    return {normalize(w) for w in words.split()}


# Question/grammar words: inko 1-token sign match se hamesha bahar rakho (even when cue=True)
_ALWAYS_SKIP_SINGLE = _norm_set(
    "i me my you your he she it we they is are am the a an to of in on at for and or "
    "can does what how who why when where show tell give help please "
    "kya hai hain ka ki ke ko se mein main mujhe mera meri mere aap tum "
    "kaise kese kaisay kaisey kon kaun kab kahan kitna kitni kitne sahi "
    "sign signs ishara ishare ishaara dikhao dikha batao bataein"
) | {normalize(w) for w in [
    "کیا", "ہے", "ہیں", "کا", "کی", "کے", "کو", "سے", "میں", "مجھے", "آپ", "تم",
    "کیسے", "کتنا", "کتنی", "کتنے", "اشارہ", "اشارے", "دکھاؤ", "دکھائیں"
]}

_NUMBER_CONTEXT = _norm_set("number num ginti digit no")

# Chhote function words: inko sign samajh ke video card nahi dikhana
# (jab tak user ne "sign/kaise/ishara" jaisa clear cue na diya ho).
_FUNCTION_WORDS = _ALWAYS_SKIP_SINGLE | {"do"}

# Ye lafz fuzzy matching se bahar: warna "karte"/"batao" jaisay chat words galti se sign ban jayein.
_NO_FUZZY = _norm_set(
    "sign signs ishara ishare ishaara dikhao dikha batao bataein about video videos "
    "level levels please learn practice meaning word words app chat kaunsi kaunse konsi "
    "konse karte karna karein karen kijiye hota hoti hote kitna kitni kitne seekha "
    "seekhna there their these those would could should which have with from this that "
    "chahiye bhi aur lekin agar nahi nahin sahi wala wali wale streak weak progress"
)

# Agar question mein ye aaye to samajh lo user sign poochh raha hai.
_SIGN_CUES = _norm_set(
    "sign signs ishara ishare ishaara kaise kese kaisay kaisey dikhao dikha show video"
) | {normalize(w) for w in ["اشارہ", "اشارے", "کیسے", "دکھاؤ", "دکھائیں"]}


# ---------------------------------------------------------------- 2. cache/state
_lock = threading.Lock()
_S: Dict = {"loaded_at": 0.0}


def _read_json(name: str, default):
    try:
        return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"chat_retrieval: could not read {name}: {exc}", flush=True)
        return default


def _variant_rank(v) -> int:
    try:
        return int(v)
    except Exception:
        return 999


def _load_all() -> Dict:
    sign_rows = (
        supabase_admin.table("signs")
        .select("id,word,display_name,variant,video_url,category,urdu_word,transliteration")
        .execute().data or []
    )
    level_rows = (
        supabase_admin.table("learning_levels").select("*").order("level_number").execute().data or []
    )
    alias_json = _read_json("chat_aliases.json", {})
    knowledge_raw = _read_json("psl_knowledge.json", [])

    by_id = {r["id"]: r for r in sign_rows}
    by_word_variant: Dict[Tuple[str, int], dict] = {}
    by_word_exact: Dict[str, dict] = {}

    # Ek lafz ki multiple rows (variants / duplicates) mein se sabse chhota variant lo
    best: Dict[str, dict] = {}
    for r in sign_rows:
        raw_word = str(r.get("word") or "").strip().lower()
        v_rank = _variant_rank(r.get("variant"))
        if raw_word:
            by_word_variant[(raw_word, v_rank)] = r
            cur_exact = by_word_exact.get(raw_word)
            if cur_exact is None or v_rank < _variant_rank(cur_exact.get("variant")):
                by_word_exact[raw_word] = r

        k = normalize(r.get("word"))
        if not k:
            continue
        cur = best.get(k)
        if cur is None or v_rank < _variant_rank(cur.get("variant")):
            best[k] = r

    # Index: har lafz ki 4 shaklein (word, display_name, Roman Urdu, Urdu script)
    # + bina space wali shakl ("thank you" aur "thankyou" dono)
    index: Dict[str, dict] = {}
    for r in best.values():
        for field in ("word", "display_name", "transliteration", "urdu_word"):
            f = normalize(r.get(field))
            if not f:
                continue
            index.setdefault(f, r)
            index.setdefault(f.replace(" ", ""), r)
    fuzzy_keys = [k for k in index if " " not in k and len(k) >= 5 and not k.isdigit()]

    # Aliases (spelling variants -> exact DB word + optional variant)
    alias_words: Dict[str, str] = {}
    alias_targets: Dict[str, Optional[dict]] = {}
    bad_word_aliases: List[Tuple[str, str]] = []

    for k, raw_target in (alias_json.get("words") or {}).items():
        if not k or not raw_target:
            continue
        nk = normalize(k)
        if isinstance(raw_target, dict):
            t_word = str(raw_target.get("word") or "").strip()
            t_var = raw_target.get("variant")
            label = f"{t_word} (variant {t_var})" if t_var is not None else t_word
        else:
            t_word = str(raw_target).strip()
            t_var = None
            label = t_word

        if not t_word:
            continue

        resolved = None
        if t_var is not None:
            resolved = by_word_variant.get((t_word.lower(), _variant_rank(t_var)))
        else:
            resolved = by_word_exact.get(t_word.lower())
            if resolved is None:
                nt = normalize(t_word)
                resolved = index.get(nt) or index.get(nt.replace(" ", ""))

        repl = normalize(t_word)
        alias_words[nk] = repl
        alias_targets[nk] = resolved
        if resolved is None:
            bad_word_aliases.append((k, label))

    sorted_alias_keys = sorted(alias_words.keys(), key=lambda key: -len(key))
    alias_regex = (
        re.compile("|".join(rf"(?<!\w){re.escape(k)}(?!\w)" for k in sorted_alias_keys))
        if sorted_alias_keys else None
    )

    # Categories
    db_cats = {r["category"] for r in sign_rows if r.get("category")}
    cat_phrases = {normalize(c): c for c in db_cats}
    bad_cat_aliases = []
    for k, v in (alias_json.get("categories") or {}).items():
        if v in db_cats:
            cat_phrases[normalize(k)] = v
        else:
            bad_cat_aliases.append((k, v))
    cat_patterns = [
        (re.compile(rf"(?<!\w){re.escape(p)}(?!\w)"), c)
        for p, c in sorted(cat_phrases.items(), key=lambda kv: -len(kv[0]))
    ]
    cat_signs: Dict[str, List[dict]] = {}
    for r in sorted(best.values(), key=lambda x: x.get("word") or ""):
        cat_signs.setdefault(r.get("category"), []).append(r)

    knowledge = []
    for ch in knowledge_raw:
        knowledge.append({**ch, "_kw": [normalize(k) for k in ch.get("keywords", []) if k]})

    return {
        "sign_rows": sign_rows, "by_id": by_id, "index": index, "fuzzy_keys": fuzzy_keys,
        "levels": level_rows, "alias_words": alias_words, "alias_targets": alias_targets,
        "alias_regex": alias_regex, "bad_word_aliases": bad_word_aliases,
        "cat_patterns": cat_patterns, "cat_signs": cat_signs, "bad_cat_aliases": bad_cat_aliases,
        "knowledge": knowledge,
    }


def _ensure_loaded(force: bool = False) -> None:
    fresh = _S.get("loaded_at") and (time.time() - _S["loaded_at"] < CACHE_TTL_S)
    if fresh and not force:
        return
    with _lock:
        fresh = _S.get("loaded_at") and (time.time() - _S["loaded_at"] < CACHE_TTL_S)
        if fresh and not force:
            return
        try:
            _S.update(_load_all())
            _S["loaded_at"] = time.time()
        except Exception as exc:
            if not _S.get("loaded_at"):
                raise                                   # pehli baar load fail = asli error
            print(f"chat_retrieval: refresh failed, using old cache: {exc}", flush=True)
            _S["loaded_at"] = time.time()               # TTL ke baad dobara try karega


def refresh_index() -> Dict[str, int]:
    """Naye signs upload ke baad cache turant reload karne ke liye."""
    _ensure_loaded(force=True)
    return {"signs": len(_S["sign_rows"]), "levels": len(_S["levels"])}


# ---------------------------------------------------------------- 3. helpers
def _public(row: dict, match: str, matched_text: Optional[str]) -> Dict:
    return {
        "sign_id": row["id"],
        "word": row.get("word"),
        "display_name": row.get("display_name") or row.get("word"),
        "urdu_word": row.get("urdu_word"),
        "transliteration": row.get("transliteration"),
        "category": row.get("category"),
        "video_url": row.get("video_url"),          # hamesha DB se
        "match": match,                              # exact | alias | fuzzy | level | category
        "matched_text": matched_text,
    }


def _apply_aliases(q: str) -> Tuple[str, set, Dict[str, dict]]:
    regex = _S.get("alias_regex")
    if not regex:
        return q, set(), {}
    hits = set()
    row_overrides: Dict[str, dict] = {}

    def _sub(m: re.Match) -> str:
        k = m.group(0)
        repl = _S["alias_words"][k]
        target_row = _S["alias_targets"].get(k)
        hits.add(repl)
        if target_row is not None:
            row_overrides[repl] = target_row
            row_overrides[repl.replace(" ", "")] = target_row
        return repl

    q = regex.sub(_sub, q)
    return q, hits, row_overrides


_LEVEL_RE = re.compile(
    r"(?<!\w)(?:level|lvl|لیول)\s*(\d{1,2})(?!\d)|(?<!\w)(\d{1,2})\s*(?:level|lvl|لیول)(?!\w)"
)


def _extract_level(q: str) -> Tuple[Optional[int], str]:
    m = _LEVEL_RE.search(q)
    if not m:
        return None, q
    num = int(m.group(1) or m.group(2))
    return num, (q[: m.start()] + " " + q[m.end():]).strip()   # "3" ko sign '3' samajhne se bachao


def _get_level(num: int) -> Optional[Dict]:
    for lv in _S["levels"]:
        if lv.get("level_number") == num:
            ids = lv.get("sign_ids") or []
            if isinstance(ids, str):
                ids = json.loads(ids)
            signs = [_public(_S["by_id"][i], "level", None) for i in ids if i in _S["by_id"]]
            return {
                "level_number": lv["level_number"],
                "title": lv.get("title"),
                "description": lv.get("description"),
                "signs": signs,
            }
    return None


# ---------------------------------------------------------------- 4. sign finder
def _find_signs(q: str, alias_hits: set, alias_rows: Optional[Dict[str, dict]] = None) -> List[Dict]:
    index = _S["index"]
    alias_rows = alias_rows or {}
    tokens = q.split()
    if not tokens:
        return []
    cue = any(t in _SIGN_CUES for t in tokens)
    has_num_ctx = any(t in _NUMBER_CONTEXT for t in tokens)
    consumed = [False] * len(tokens)
    found = []   # (position, row, match_type, text)

    # Pass 1 — exact: pehle 3-lafz, phir 2-lafz, phir 1-lafz ("thank you" pehle pakda jaye)
    for n in (3, 2, 1):
        for i in range(len(tokens) - n + 1):
            if any(consumed[i:i + n]):
                continue
            span = tokens[i:i + n]
            if n == 1:
                tok = span[0]
                if tok in _ALWAYS_SKIP_SINGLE:
                    continue
                if tok == "do" and not has_num_ctx:
                    continue
                if tok in _FUNCTION_WORDS and not cue:
                    continue
                if tok.isdigit() and not (cue or len(tokens) <= 3):
                    continue
            for cand in (" ".join(span), "".join(span)):
                row = alias_rows.get(cand) or index.get(cand)
                if row:
                    for j in range(i, i + n):
                        consumed[j] = True
                    found.append((i, row, "alias" if cand in alias_hits else "exact", cand))
                    break

    # Pass 2 — fuzzy: sirf tab chale jab koi exact/alias match na mila ho, word 5+ letters ho, aur high cutoff ho
    if not found:
        for i, tok in enumerate(tokens):
            if consumed[i] or len(tok) < 5 or tok.isdigit() or tok in _FUNCTION_WORDS or tok in _NO_FUZZY:
                continue
            hit = difflib.get_close_matches(tok, _S["fuzzy_keys"], n=1, cutoff=FUZZY_CUTOFF)
            if hit:
                found.append((i, index[hit[0]], "fuzzy", f"{tok}->{hit[0]}"))

    found.sort(key=lambda x: x[0])
    out, seen = [], set()
    for _, row, mtype, text in found:
        if row["id"] in seen:
            continue
        seen.add(row["id"])
        out.append(_public(row, mtype, text))
        if len(out) >= MAX_SIGNS:
            break
    return out


# ---------------------------------------------------------------- 5. category / knowledge / personal
def _find_category(q: str) -> Optional[Dict]:
    for pat, cat in _S["cat_patterns"]:
        if pat.search(q):
            rows = _S["cat_signs"].get(cat, [])
            return {
                "name": cat,
                "count": len(rows),
                "signs": [_public(r, "category", None) for r in rows[:MAX_CATEGORY_SIGNS]],
            }
    return None


def _find_knowledge(q: str, top_k: int = 2) -> List[Dict]:
    scored = []
    for ch in _S["knowledge"]:
        score = sum(2 for kw in ch["_kw"] if _contains(q, kw))
        if score:
            scored.append((score, ch))
    scored.sort(key=lambda x: -x[0])
    return [
        {"id": ch["id"], "title": ch.get("title"), "text_en": ch.get("text_en"),
         "text_ur": ch.get("text_ur"), "score": s}
        for s, ch in scored[:top_k]
    ]


_PERSONAL_CUES = _norm_set("meri mera mere my mine") | {normalize(w) for w in ["میری", "میرا", "میرے"]}
_PERSONAL_TOPICS = {
    "weak": [normalize(w) for w in ["weak", "kamzor", "کمزور", "review", "revise"]],
    "streak": [normalize(w) for w in ["streak", "اسٹریک"]],
    "progress": [normalize(w) for w in ["progress", "xp", "points", "score", "level", "learned",
                                         "mastered", "kitna", "kitni", "seekha", "سیکھا", "پروگریس"]],
}
_RECO_PHRASES = [normalize(p) for p in [
    "what should i practice", "kya practice karun", "kya practice karoon",
    "recommend", "recommendation", "suggest", "kya seekhun"]]


def _personal_topics(q: str) -> List[str]:
    has_cue = bool(set(q.split()) & _PERSONAL_CUES)
    if has_cue:
        return [t for t, words in _PERSONAL_TOPICS.items() if any(_contains(q, w) for w in words)]
    if any(_contains(q, p) for p in _RECO_PHRASES):
        return ["weak"]
    return []


# ---------------------------------------------------------------- 6. public entry
def retrieve(question: str) -> Dict:
    """7b isi ko call karega. Sab kuch in-memory, DB sirf cache refresh pe."""
    _ensure_loaded()
    norm_q = normalize(question)
    level_num, q_no_level = _extract_level(norm_q)
    aliased, alias_hits, alias_rows = _apply_aliases(q_no_level)

    personal = _personal_topics(norm_q)
    signs = [] if personal else _find_signs(aliased, alias_hits, alias_rows)
    level = _get_level(level_num) if level_num else None
    category = _find_category(norm_q)
    knowledge = _find_knowledge(norm_q)

    return {
        "normalized": aliased,
        "signs": signs,
        "level": level,
        "category": category,
        "knowledge": knowledge,
        "personal_topics": personal,
        "matched_any": bool(signs or level or category or knowledge or personal),
    }


# ---------------------------------------------------------------- 7. self-check
def selfcheck() -> None:
    _ensure_loaded(force=True)
    print(f"\nsigns rows: {len(_S['sign_rows'])} | index keys: {len(_S['index'])} | "
          f"levels: {len(_S['levels'])} | knowledge chunks: {len(_S['knowledge'])} | "
          f"aliases: {len(_S['alias_words'])}")

    bad = _S["bad_word_aliases"]
    print("\nALIAS targets jo DB mein nahi mile (inko theek karo ya hata do):")
    print("  " + (", ".join(f"{k} -> {v}" for k, v in bad) if bad else "koi nahi, sab theek"))
    print("CATEGORY aliases jo DB category se match nahi hue:")
    print("  " + (", ".join(f"{k} -> {v}" for k, v in _S["bad_cat_aliases"]) if _S["bad_cat_aliases"] else "koi nahi, sab theek"))


SAMPLES = [
    "thank you kaise karte hain",
    "shukria ka sign dikhao",
    "how do I sign thankyou",
    "pani ka ishara",
    "mujhe teacher ka sign batao",
    "forty ka sign",
    "شکریہ کا اشارہ",
    "level 3 mein kya hai",
    "rang kaun kaun se hain",
    "PSL kya hai",
    "camera mein sign sahi nahi pehchan raha",
    "mera streak kitna hai",
    "meri weak signs kaunsi hain",
    "bitcoin ka price kya hai",
    "salam ka sign",
    "hello ka sign",
    "walaikum assalam",
]


def _show(question: str) -> None:
    r = retrieve(question)
    print(f"\nQ: {question}\n   normalized: {r['normalized']}")
    for s in r["signs"]:
        print(f"   SIGN  {s['word']} | {s['urdu_word']} | {s['transliteration']} | {s['match']} ({s['matched_text']}) [id={s['sign_id']}]")
    if r["level"]:
        words = ", ".join(s["word"] for s in r["level"]["signs"])
        print(f"   LEVEL {r['level']['level_number']}: {r['level']['title']} -> {words}")
    if r["category"]:
        print(f"   CATEGORY {r['category']['name']} ({r['category']['count']} signs)")
    for k in r["knowledge"]:
        print(f"   KNOW  {k['id']} (score {k['score']})")
    if r["personal_topics"]:
        print(f"   PERSONAL {r['personal_topics']}")
    if not r["matched_any"]:
        print("   (kuch match nahi hua -> 7b mein out-of-scope refusal)")


if __name__ == "__main__":
    # Windows console mein Urdu theek dikhane ke liye
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    selfcheck()
    for q in SAMPLES:
        _show(q)
    print("\nApna question likho (khali Enter = exit):")
    while True:
        try:
            q = input("> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not q:
            break
        _show(q)
