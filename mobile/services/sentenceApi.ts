import { API_URL } from '../lib/config';

export interface SentenceWordInput {
  word: string;
  urdu: string;
  english: string;
}

export interface SentenceResult {
  urdu: string;
  english: string;
  source: 'gemini' | 'fallback';
  reason?: string | null;
  latency_ms?: number;
}

const SENTENCE_TIMEOUT_MS = 15000;

export function plainJoin(words: SentenceWordInput[]): SentenceResult {
  return {
    urdu: words.map((w) => w.urdu).join(' '),
    english: words.map((w) => w.english).join(' '),
    source: 'fallback',
  };
}

/**
 * Asks the backend (Gemini) to build one sentence from the recognised words.
 * Never throws: on any failure it returns a plain join so the screen always has something to show/speak.
 */
export async function buildSentence(words: SentenceWordInput[]): Promise<SentenceResult> {
  if (words.length === 0) return { urdu: '', english: '', source: 'fallback' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SENTENCE_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}/api/translate/sentence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        words: words.map((w) => ({ word: w.word, urdu: w.urdu, english: w.english })),
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`sentence request failed (${response.status})`);
    const data = await response.json();
    if (!data?.urdu || !data?.english) throw new Error('empty sentence');
    return data as SentenceResult;
  } catch {
    return { ...plainJoin(words), reason: 'app_fallback' };
  } finally {
    clearTimeout(timer);
  }
}