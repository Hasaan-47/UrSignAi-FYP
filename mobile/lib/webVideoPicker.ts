import { Platform } from 'react-native';

export interface PickedWebVideo {
  uri: string;
  file: File;
}

/**
 * Browser-only helper that prompts the user to record (on mobile browsers via capture="user")
 * or select a short sign video clip and returns an object URL suitable for FormData upload.
 */
export function pickWebVideo(): Promise<PickedWebVideo | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.setAttribute('capture', 'user');
    input.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = () => {
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      resolve({ uri: URL.createObjectURL(file), file });
    };

    input.addEventListener('cancel', () => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve(null);
      }
    });

    document.body.appendChild(input);
    input.click();
  });
}
