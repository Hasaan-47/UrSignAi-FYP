import { API_URL } from '../lib/config';
import { supabase } from '../lib/supabase';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ChatSign = {
  sign_id: string;
  word: string | null;
  display_name: string | null;
  urdu_word: string | null;
  transliteration: string | null;
  category: string | null;
  video_url: string | null;
};

/** One message in the conversation history we send up to the backend. */
export type ChatHistoryItem = {
  role: 'user' | 'assistant';
  text: string;
};

/** Full response from POST /api/chat */
export type ChatReply = {
  reply: string;                   // Gemini's text response
  attached_signs: ChatSign[];      // 0-6 sign video cards (from DB only)
  sources: string[];               // which tools were called e.g. ["find_signs"]
  suggested_prompts: string[];     // follow-up chips to show in UI
  latency_ms: number;
};

// ─── Auth helper ─────────────────────────────────────────────────────────────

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

// ─── API call ─────────────────────────────────────────────────────────────────

/**
 * Send a user message to the chatbot.
 *
 * @param message  The current user message (max 300 chars — backend guards this).
 * @param history  Last few messages for follow-up context (optional).
 */
export async function sendChatMessage(
  message: string,
  history: ChatHistoryItem[] = [],
): Promise<ChatReply> {
  const headers = await authHeaders();

  const res = await fetch(`${API_URL}/api/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, history }),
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
