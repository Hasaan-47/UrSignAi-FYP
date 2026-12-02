/**
 * Demo mock backend. Patches global fetch so every call the app makes to the
 * FastAPI server (signs, learning, progress, predict, translate, text-to-sign,
 * chat) is answered locally from ./data.json. Anything else goes to the real fetch.
 * Progress lives in memory and resets when the app reloads.
 */
import data from './data.json';

// ---------- Seed data ----------

type DemoSign = {
  id: string;
  word: string;
  display_name: string;
  variant: number;
  video_url: string;
  category: string | null;
  urdu_word: string | null;
  transliteration: string | null;
  created_at: string;
};

const URDU: Record<string, [string, string]> = {
  hello: ['ہیلو', 'hello'],
  goodbye: ['خدا حافظ', 'khuda hafiz'],
  thank_you: ['شکریہ', 'shukriya'],
  please: ['براہ کرم', 'barah-e-karam'],
  welcome: ['خوش آمدید', 'khush aamdeed'],
  good_morning: ['صبح بخیر', 'subah bakhair'],
  good_night: ['شب بخیر', 'shab bakhair'],
  yes: ['ہاں', 'haan'],
  you: ['آپ', 'aap'],
  we: ['ہم', 'hum'],
  mother: ['ماں', 'maan'],
  father: ['والد', 'walid'],
  brother: ['بھائی', 'bhai'],
  sister: ['بہن', 'behan'],
  baby: ['بچہ', 'bacha'],
  water: ['پانی', 'paani'],
  apple: ['سیب', 'saib'],
  banana: ['کیلا', 'kela'],
  mango: ['آم', 'aam'],
  happy: ['خوش', 'khush'],
  sad: ['اداس', 'udaas'],
  tired: ['تھکا ہوا', 'thaka hua'],
  sick: ['بیمار', 'beemar'],
  help: ['مدد', 'madad'],
  need: ['ضرورت', 'zaroorat'],
  want: ['چاہیے', 'chahiye'],
  go: ['جاؤ', 'jao'],
  come: ['آؤ', 'aao'],
  doctor: ['ڈاکٹر', 'doctor'],
  hospital: ['ہسپتال', 'haspataal'],
  school: ['اسکول', 'school'],
  teacher: ['استاد', 'ustaad'],
  student: ['طالب علم', 'talib-e-ilm'],
  money: ['پیسے', 'paisay'],
  how_much: ['کتنے کا', 'kitnay ka'],
  love: ['محبت', 'mohabbat'],
  dog: ['کتا', 'kutta'],
  cow: ['گائے', 'gaye'],
  elephant: ['ہاتھی', 'haathi'],
  red: ['لال', 'laal'],
  blue: ['نیلا', 'neela'],
  green: ['ہرا', 'hara'],
  good: ['اچھا', 'acha'],
  what: ['کیا', 'kya'],
  how: ['کیسے', 'kaise'],
  who: ['کون', 'kaun'],
  learn: ['سیکھنا', 'seekhna'],
  understand: ['سمجھنا', 'samajhna'],
};

const SIGNS: DemoSign[] = (data.signs as DemoSign[]).map((s) => {
  const u = URDU[s.word];
  return u ? { ...s, urdu_word: u[0], transliteration: u[1] } : s;
});
const SIGN_BY_ID = new Map(SIGNS.map((s) => [s.id, s]));
const SIGN_BY_WORD = new Map(SIGNS.map((s) => [s.word, s]));
const VOCAB = SIGNS.filter((s) => s.urdu_word);

// ---------- In-memory progress ----------

type Progress = { mastery_status: string; mastered_once: boolean; confidence: number; next_review_at: string | null };
const progress = new Map<string, Progress>();
let xp = 120;
let sessions = 9;
const streak = { current: 3, longest: 7, last: new Date().toISOString().slice(0, 10) };

// Head start so the dashboard isn't empty: level 1 mostly done, one weak sign.
(() => {
  const lvl1 = data.levels[0]?.sign_ids ?? [];
  lvl1.slice(0, 3).forEach((id) =>
    progress.set(id, { mastery_status: 'mastered', mastered_once: true, confidence: 92, next_review_at: daysFromNow(4) }),
  );
  if (lvl1[3]) progress.set(lvl1[3], { mastery_status: 'weak', mastered_once: false, confidence: 41, next_review_at: daysFromNow(1) });
})();

function daysFromNow(d: number) {
  return new Date(Date.now() + d * 86400000).toISOString();
}

function levelsResponse() {
  let unlocked = true;
  return data.levels.map((lvl) => {
    const signs = lvl.sign_ids
      .map((id) => SIGN_BY_ID.get(id))
      .filter(Boolean)
      .map((s) => {
        const p = progress.get(s!.id);
        return {
          id: s!.id,
          word: s!.word,
          video_url: s!.video_url,
          mastery_status: p?.mastery_status ?? 'new',
          mastered_once: p?.mastered_once ?? false,
        };
      });
    const done = signs.every((s) => s.mastered_once);
    const status = done ? 'completed' : unlocked ? 'in_progress' : 'locked';
    if (!done) unlocked = false;
    return {
      id: `level-${lvl.level_number}`,
      level_number: lvl.level_number,
      title: lvl.title,
      description: `Practice ${signs.length} signs in this level.`,
      status,
      signs,
    };
  });
}

// ---------- Recognition ----------

let demoTarget: string | null = null;
/** Set by the demo camera from the current screen's `word` param. */
export function setDemoTarget(word: string | null) {
  demoTarget = word;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const band = (c: number) => (c >= 0.8 ? 'green' : c >= 0.5 ? 'amber' : 'red');
const round = (n: number) => Math.round(n * 1000) / 1000;

function predict() {
  const target = demoTarget && SIGN_BY_WORD.has(demoTarget) ? demoTarget : null;
  let word: string;
  let confidence: number;
  if (target && Math.random() < 0.75) {
    word = target;
    confidence = rand(0.82, 0.97);
  } else if (target) {
    word = pick(SIGNS.filter((s) => s.word !== target)).word;
    confidence = rand(0.45, 0.75);
  } else {
    word = pick(SIGNS).word;
    confidence = pick([rand(0.82, 0.96), rand(0.82, 0.96), rand(0.55, 0.79), rand(0.3, 0.49)]);
  }
  const others = SIGNS.filter((s) => s.word !== word);
  const second = rand(0.02, Math.min(0.3, 1 - confidence));
  const third = rand(0.005, Math.max(0.01, (1 - confidence - second) / 2));
  return {
    predicted_word: word,
    confidence: round(confidence),
    feedback_band: band(confidence),
    top3: [
      { word, confidence: round(confidence) },
      { word: pick(others).word, confidence: round(second) },
      { word: pick(others).word, confidence: round(third) },
    ],
  };
}

function translateClip() {
  const roll = Math.random();
  const ms = Math.round(rand(180, 420));
  if (roll < 0.12) {
    return {
      status: 'no_hands', message: 'No hands detected', confidence: 0, reason: 'no_hands',
      hand_frame_ratio: 0, inference_ms: ms, top3: [],
    };
  }
  const s = pick(VOCAB);
  const confidence = roll < 0.25 ? rand(0.55, 0.79) : rand(0.8, 0.97);
  return {
    status: 'ok',
    message: 'Recognised',
    word: s.word,
    urdu: s.urdu_word,
    english: s.display_name,
    confidence: round(confidence),
    level: confidence >= 0.8 ? 'green' : 'amber',
    reason: null,
    hand_frame_ratio: round(rand(0.7, 1)),
    inference_ms: ms,
    top3: [{ word: s.word, confidence: round(confidence), in_vocab: true }],
  };
}

// ---------- Text-to-sign & chat ----------

function tokenize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
}

function textToSign(text: string) {
  const tokens = tokenize(text);
  const clips: any[] = [];
  const unmatched: string[] = [];
  const skipped: string[] = [];
  const STOP = new Set(['a', 'an', 'the', 'is', 'am', 'are', 'to', 'of', 'and', 'i', 'my']);
  let i = 0;
  while (i < tokens.length) {
    let matched = false;
    for (let n = Math.min(5, tokens.length - i); n >= 1; n--) {
      const key = tokens.slice(i, i + n).join('_');
      const s = SIGN_BY_WORD.get(key) ?? SIGN_BY_WORD.get(key.replace(/'/g, ''));
      if (s) {
        clips.push({
          position: clips.length,
          matched_text: tokens.slice(i, i + n).join(' '),
          sign_id: s.id,
          word: s.word,
          display_name: s.display_name,
          urdu_word: s.urdu_word,
          transliteration: s.transliteration,
          video_url: s.video_url || null,
        });
        i += n;
        matched = true;
        break;
      }
    }
    if (!matched) {
      (STOP.has(tokens[i]) ? skipped : unmatched).push(tokens[i]);
      i += 1;
    }
  }
  const counted = clips.length + unmatched.length;
  return { original_text: text, clips, unmatched, skipped, coverage: counted ? clips.length / counted : 0 };
}

function toChatSign(s: DemoSign) {
  return {
    sign_id: s.id, word: s.word, display_name: s.display_name, urdu_word: s.urdu_word,
    transliteration: s.transliteration, category: s.category, video_url: s.video_url || null,
  };
}

function chat(message: string) {
  const msg = message.toLowerCase();
  // Ignore question wording ("how do I sign…", "what is…") when picking sign cards.
  const FILLER = new Set(['how', 'what', 'who', 'whose', 'be', 'you', 'this', 'all', 'any', 'some', 'show', 'me', 'sign', 'signs', 'is', 'for']);
  const matched = textToSign(message).clips.map((c) => SIGN_BY_ID.get(c.sign_id)!);
  const meaningful = matched.filter((s) => !FILLER.has(s.word));
  const signs = (meaningful.length ? meaningful : matched.length === 1 ? matched : []).slice(0, 6);
  const category = [...new Set(SIGNS.map((s) => s.category ?? ''))]
    .find((c) => c && msg.includes(c.toLowerCase().split(' ')[0]));
  const knowledge = data.knowledge.find((k) => k.keywords.some((kw) => msg.includes(kw.toLowerCase())));
  const sources: string[] = [];
  let reply: string;
  let attached = signs;

  if (knowledge) {
    reply = knowledge.text_en;
    sources.push('psl_knowledge');
  } else if (signs.length) {
    reply = `Here ${signs.length === 1 ? 'is the sign' : 'are the signs'} for ${signs.map((s) => `"${s.display_name}"`).join(', ')}. Open a card to see it in the dictionary.`;
    sources.push('find_signs');
  } else if (category) {
    attached = SIGNS.filter((s) => s.category === category).slice(0, 6);
    reply = `Here are some signs from the ${category} category.`;
    sources.push('find_signs');
  } else if (/progress|streak|xp|level/.test(msg)) {
    const done = levelsResponse().filter((l) => l.status === 'completed').length;
    reply = `You're on a ${streak.current}-day streak with ${xp} XP and ${done} level(s) completed. Keep going!`;
    sources.push('get_progress');
  } else {
    reply = "I'm the UrSignAI demo assistant. Ask me how to sign a word (e.g. \"how do I sign thank you?\"), about a category like animals, about PSL, or about your progress.";
  }

  return {
    reply: `${reply}\n\n(Demo mode: answers come from a local mock, not Gemini.)`,
    attached_signs: attached.map(toChatSign),
    sources,
    suggested_prompts: ['How do I sign thank you?', 'Show me animal signs', 'What is PSL?', 'How is my progress?'],
    latency_ms: Math.round(rand(250, 700)),
  };
}

// ---------- Router ----------

type Handler = (ctx: { query: Record<string, string>; body: any; params: string[] }) => any;

const routes: [string, RegExp, Handler][] = [
  ['GET', /^\/signs\/?$/, ({ query }) => (query.category ? SIGNS.filter((s) => s.category === query.category) : SIGNS)],
  ['GET', /^\/signs\/categories\/?$/, () => [...new Set(SIGNS.map((s) => s.category).filter(Boolean))].sort()],
  ['GET', /^\/signs\/search\/?$/, ({ query }) => {
    const q = (query.q ?? '').toLowerCase().trim();
    return SIGNS.filter((s) =>
      s.word.toLowerCase().includes(q.replace(/\s+/g, '_')) ||
      s.display_name.toLowerCase().includes(q) ||
      (s.urdu_word ?? '').includes(q) ||
      (s.transliteration ?? '').toLowerCase().includes(q));
  }],
  ['GET', /^\/signs\/([^/]+)\/?$/, ({ params }) => SIGN_BY_ID.get(params[0]) ?? { __status: 404, detail: 'Sign not found' }],

  ['GET', /^\/api\/learning\/levels\/?$/, () => levelsResponse()],
  ['GET', /^\/api\/learning\/recommendations\/?$/, () => {
    const items = [...progress.entries()].map(([id, p]) => ({
      sign_id: id, word: SIGN_BY_ID.get(id)?.word ?? id, confidence: p.confidence, p,
    }));
    const now = Date.now();
    return {
      weak_signs: items.filter((i) => i.p.mastery_status === 'weak')
        .map(({ p, ...r }) => ({ ...r, reason: 'Low confidence on your last attempt' })),
      due_for_review: items.filter((i) => i.p.next_review_at && Date.parse(i.p.next_review_at) <= now + 86400000)
        .map(({ p, ...r }) => ({ ...r, reason: 'Due for spaced-repetition review' })),
    };
  }],
  ['POST', /^\/api\/learning\/attempt\/?$/, ({ body }) => {
    const sign = SIGN_BY_ID.get(body?.sign_id);
    if (!sign) return { __status: 404, detail: 'Sign not found' };
    const isCorrect = body.predicted_word === sign.word;
    const conf = Number(body.confidence) || 0;
    const prev = progress.get(sign.id);
    const status = isCorrect ? (conf >= 80 ? 'mastered' : 'decaying') : 'weak';
    const next = daysFromNow(isCorrect ? 4 : 1);
    progress.set(sign.id, {
      mastery_status: status,
      mastered_once: (prev?.mastered_once ?? false) || status === 'mastered',
      confidence: conf,
      next_review_at: next,
    });
    const xpAwarded = isCorrect ? 10 : 0;
    xp += xpAwarded;
    sessions += 1;
    return {
      is_correct: isCorrect,
      mastery_status: status,
      xp_awarded: xpAwarded,
      next_review_at: next,
      feedback: isCorrect
        ? `Great job! "${sign.display_name}" recognised with ${Math.round(conf)}% confidence.`
        : `That looked like "${body.predicted_word}". Watch the reference again and retry.`,
    };
  }],
  ['GET', /^\/progress\/me\/?$/, () => ({
    current_streak: streak.current,
    longest_streak: streak.longest,
    total_practice_sessions: sessions,
    last_activity_date: streak.last,
    xp_points: xp,
  })],
  ['POST', /^\/progress\/update\/?$/, () => ({ ok: true })],
  ['GET', /^\/users\/me\/?$/, () => ({ id: 'demo-user', email: 'demo@ursignai.app', full_name: 'Demo User', xp_points: xp })],

  ['POST', /^\/api\/predict\/video\/?$/, () => predict()],
  ['POST', /^\/api\/translate\/clip\/?$/, () => translateClip()],
  ['GET', /^\/api\/translate\/vocab\/?$/, () => ({
    total_enabled: VOCAB.length, by_source: { demo: VOCAB.length }, words: VOCAB.map((s) => s.word),
  })],
  ['POST', /^\/api\/translate\/sentence\/?$/, ({ body }) => {
    const words: { urdu: string; english: string }[] = body?.words ?? [];
    const english = words.map((w) => w.english).join(' ');
    return {
      urdu: words.map((w) => w.urdu).join(' ') + '۔',
      english: english.charAt(0).toUpperCase() + english.slice(1).toLowerCase() + '.',
      source: 'fallback',
      reason: 'demo_mode',
      latency_ms: Math.round(rand(80, 200)),
    };
  }],
  ['POST', /^\/api\/text-to-sign\/?$/, ({ body }) => textToSign(String(body?.text ?? ''))],
  ['POST', /^\/api\/chat\/?$/, ({ body }) => chat(String(body?.message ?? ''))],
];

function parseUrl(url: string) {
  const m = url.match(/^[a-z]+:\/\/[^/]+(\/[^?#]*)?(\?[^#]*)?/i);
  const path = m?.[1] ?? '/';
  const query: Record<string, string> = {};
  (m?.[2] ?? '').replace(/^\?/, '').split('&').filter(Boolean).forEach((pair) => {
    const [k, v = ''] = pair.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
  });
  return { path, query };
}

function jsonResponse(body: any, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const realFetch: typeof fetch = globalThis.fetch.bind(globalThis);

const demoFetch: typeof fetch = async (input: any, init?: any) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input);
  const method = String(init?.method ?? input?.method ?? 'GET').toUpperCase();
  const { path, query } = parseUrl(url);
  const isExternal = /supabase\.co|googleapis|gstatic|expo\.dev|expo\.io/.test(url);

  if (!isExternal) {
    for (const [m, re, handler] of routes) {
      const match = path.match(re);
      if (m !== method || !match) continue;
      let body: any = null;
      if (typeof init?.body === 'string') {
        try { body = JSON.parse(init.body); } catch {}
      }
      await new Promise((r) => setTimeout(r, rand(150, 450)));
      if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const result = handler({ query, body, params: match.slice(1) });
      if (result && typeof result === 'object' && '__status' in result) {
        const { __status, ...rest } = result;
        return jsonResponse(rest, __status);
      }
      return jsonResponse(result);
    }
  }
  return realFetch(input, init);
};

globalThis.fetch = demoFetch;
console.log('[UrSignAI] Demo mode on: backend, Supabase and camera are mocked locally.');
