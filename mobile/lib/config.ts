import Constants from 'expo-constants';

// Priority: 1) EXPO_PUBLIC_API_URL  2) laptop IP taken from the Expo dev server  3) fallback
function resolveApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
  }

  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.5:8081"
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:8000`;

  return 'http://192.168.137.1:8000';
}

export const API_URL = resolveApiUrl();
console.log('API_URL =', API_URL);
