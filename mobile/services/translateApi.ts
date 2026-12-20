import { Platform } from 'react-native';
import { API_URL } from '../lib/config';

export interface Top3Item {
 word: string;
 confidence: number;
 in_vocab: boolean;
}

export interface TranslateClipResponse {
 status: 'ok' | 'no_hands' | 'unclear';
 message: string;
 word?: string | null;
 urdu?: string | null;
 english?: string | null;
 confidence: number;
 level?: 'green' | 'amber' | null;
 reason?: 'no_hands' | 'low_confidence' | 'not_in_vocab' | null;
 hand_frame_ratio: number;
 inference_ms: number;
 top3: Top3Item[];
}

export interface VocabSummary {
 total_enabled: number;
 by_source: Record<string, number>;
 words: string[];
}

const CLIP_TIMEOUT_MS = 20000;

/**
* Uploads a recorded video clip to the backend Module 5 translation endpoint.
* @param videoUri - local file URI from expo-camera's recordAsync()
*/
export async function translateClip(videoUri: string): Promise<TranslateClipResponse> {
 const formData = new FormData();
 if (Platform.OS === 'web') {
  const blob = await (await fetch(videoUri)).blob();
  formData.append('file', blob, 'convo_clip.mp4');
 } else {
  formData.append('file', {
   uri: videoUri,
   name: 'convo_clip.mp4',
   type: 'video/mp4',
  } as any);
 }

 const controller = new AbortController();
 const timer = setTimeout(() => controller.abort(), CLIP_TIMEOUT_MS);

 try {
  const response = await fetch(`${API_URL}/api/translate/clip`, {
   method: 'POST',
   body: formData,
   headers: { Accept: 'application/json' },
   signal: controller.signal,
  });

  if (!response.ok) {
   let detail = `Translation request failed (${response.status})`;
   const raw = await response.text(); // read body ONCE
   try {
    const errorJson = JSON.parse(raw);
    if (errorJson?.detail) {
     detail = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
    }
   } catch {
    if (raw) detail = raw;
   }
   throw new Error(detail);
  }

  return await response.json();
 } finally {
  clearTimeout(timer);
 }
}

/**
* Fetches the active conversation vocabulary from the backend.
*/
export async function getTranslationVocab(): Promise<VocabSummary> {
 const response = await fetch(`${API_URL}/api/translate/vocab`, {
  headers: { Accept: 'application/json' },
 });

 if (!response.ok) {
  throw new Error(`Failed to fetch vocabulary (${response.status})`);
 }

 return response.json();
}
