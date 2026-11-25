import { API_URL } from '../lib/config';
import { supabase } from '../lib/supabase';

export type SignClip = {
  position: number;
  matched_text: string;
  sign_id: string;
  word: string;
  display_name: string | null;
  urdu_word: string | null;
  transliteration: string | null;
  video_url: string | null;
};

export type TextToSignResult = {
  original_text: string;
  clips: SignClip[];
  unmatched: string[];
  skipped: string[];
  coverage: number;
};

// Same pattern as services/learningApi.ts
async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Session expired. Please log in again.');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

export async function convertTextToSign(text: string): Promise<TextToSignResult> {
  const headers = await authHeaders();

  const res = await fetch(`${API_URL}/api/text-to-sign`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    let detail = `Server error (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err.detail === 'string') detail = err.detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}