import * as Speech from 'expo-speech';

/** True if the phone has at least one Urdu TTS voice installed. */
export async function hasUrduVoice(): Promise<boolean> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices.some((v) => (v.language || '').toLowerCase().startsWith('ur'));
  } catch {
    return false;
  }
}

export function speak(text: string, language: string, onEnd: () => void) {
  Speech.stop();
  Speech.speak(text, {
    language,
    rate: 0.9,
    onDone: onEnd,
    onStopped: onEnd,
    onError: onEnd,
  });
}

export function stopSpeaking() {
  Speech.stop();
}