import { Platform } from "react-native";
import { API_URL } from "../lib/config";

export interface WordConfidence {
  word: string;
  confidence: number;
}

export interface PredictionResult {
  predicted_word: string;
  confidence: number;
  feedback_band: "green" | "amber" | "red";
  top3: WordConfidence[];
}

const TIMEOUT_MS = 30000;
const MAX_ATTEMPTS = 2;

/**
 * Helper to execute a fetch request with an AbortController timeout.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Uploads a recorded video clip to the backend for sign prediction.
 * Mirrors the pattern used in signsApi.ts for consistency.
 *
 * @param videoUri - local file URI from expo-camera's recordAsync() (e.g. "file:///...")
 */
export async function predictSignFromVideo(
  videoUri: string
): Promise<PredictionResult> {
  const url = `${API_URL}/api/predict/video`;
  let lastErrorType: "timeout" | "network" | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    console.log(`predict attempt ${attempt} -> ${url}`);

    const formData = new FormData();
    if (Platform.OS === "web") {
      // On web browsers, FormData requires a real Blob/File rather than RN's { uri, name, type } shim.
      const blob = await (await fetch(videoUri)).blob();
      formData.append("file", blob, "practice_clip.mp4");
    } else {
      // React Native's FormData expects this specific shape for file uploads —
      // not a real Blob, just an object with uri/name/type. This matches what
      // FastAPI's UploadFile expects on the other end.
      formData.append("file", {
        uri: videoUri,
        name: "practice_clip.mp4",
        type: "video/mp4",
      } as any);
    }

    try {
      const response = await fetchWithTimeout(
        url,
        {
          method: "POST",
          body: formData,
          headers: {
            // Do NOT manually set 'Content-Type': 'multipart/form-data' here —
            // React Native needs to set it itself so it includes the correct
            // multipart boundary string.
            Accept: "application/json",
          },
        },
        TIMEOUT_MS
      );

      // If the server responds with a non-2xx status, throw immediately and do NOT retry.
      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(
          `Prediction request failed (${response.status}): ${errorBody}`
        );
      }

      return (await response.json()) as PredictionResult;
    } catch (err: any) {
      const errMsg = err?.message ?? String(err);
      console.log(`predict attempt ${attempt} failed: ${errMsg}`);

      // If server responded with a non-2xx HTTP status, do NOT retry.
      if (errMsg.startsWith("Prediction request failed (")) {
        throw err;
      }

      const isTimeout =
        err?.name === "AbortError" ||
        errMsg.toLowerCase().includes("abort") ||
        errMsg.toLowerCase().includes("timeout");

      lastErrorType = isTimeout ? "timeout" : "network";

      // If we still have attempts left, retry.
      if (attempt < MAX_ATTEMPTS) {
        continue;
      }
    }
  }

  // Final failure after exhausting retries
  if (lastErrorType === "timeout") {
    throw new Error("The server took too long to answer. Try again.");
  }

  throw new Error(
    `Cannot reach the server at ${API_URL}. Check that the laptop and phone are on the same WiFi and uvicorn is running.`
  );
}
