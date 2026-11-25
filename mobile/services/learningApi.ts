import { API_URL } from '../lib/config';
import { supabase } from '../lib/supabase';

// ---------- Types (mirror app/models/learning.py) ----------

export interface LevelSign {
  id: string;
  word: string;
  video_url: string;
  mastery_status: string; // new | weak | decaying | mastered
  mastered_once?: boolean;
}

export interface Level {
  id: string;
  level_number: number;
  title: string;
  description?: string | null;
  status: string; // locked | in_progress | completed
  signs: LevelSign[];
}

export interface AttemptResponse {
  is_correct: boolean;
  mastery_status: string;
  xp_awarded: number;
  next_review_at?: string | null;
  feedback: string;
}

export interface RecommendationItem {
  sign_id: string;
  word: string;
  confidence: number;
  reason: string;
}

export interface Recommendations {
  weak_signs: RecommendationItem[];
  due_for_review: RecommendationItem[];
}

export interface ProgressSummary {
  current_streak: number;
  longest_streak: number;
  total_practice_sessions: number;
  last_activity_date: string | null;
}

// ---------- Helpers ----------

/** "thank_you" -> "Thank you" */
export function formatWord(word: string | undefined | null): string {
  if (!word) return '';
  const spaced = word.replace(/[_-]+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type MasteryKind = 'mastered' | 'decaying' | 'weak' | 'new';

export function masteryKind(status?: string | null): MasteryKind {
  const s = (status ?? 'new').toLowerCase();
  if (s.includes('master')) return 'mastered';
  if (s.includes('decay')) return 'decaying';
  if (s.includes('weak')) return 'weak';
  return 'new';
}

/** Sign "done" tab maana jata hai jab wo kabhi mastered ho chuka ho. */
export function isSignDone(sign: LevelSign): boolean {
  return sign.mastered_once ?? masteryKind(sign.mastery_status) === 'mastered';
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Session expired. Please log in again.');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // body JSON nahi tha, default message rehne do
    }
    throw new Error(detail);
  }
  return res.json();
}

// ---------- Endpoints ----------

export function getLevels(): Promise<Level[]> {
  return request<Level[]>('/api/learning/levels');
}

export function getRecommendations(): Promise<Recommendations> {
  return request<Recommendations>('/api/learning/recommendations');
}

export function getProgressSummary(): Promise<ProgressSummary> {
  return request<ProgressSummary>('/progress/me');
}

/**
 * @param confidence model ki confidence, 0 se 1 ke beech (PredictionResult.confidence)
 * Backend 0-100 scale use karta hai, isliye yahan x100 karke bhejte hain.
 */
export function logAttempt(
  signId: string,
  predictedWord: string,
  confidence: number,
): Promise<AttemptResponse> {
  return request<AttemptResponse>('/api/learning/attempt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sign_id: signId,
      predicted_word: predictedWord,
      confidence: confidence * 100,
    }),
  });
}