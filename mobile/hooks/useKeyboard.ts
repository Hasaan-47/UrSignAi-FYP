import { useEffect, useState } from 'react';
import { Keyboard, KeyboardEvent, Platform } from 'react-native';

/**
 * Current software-keyboard state.
 *
 * iOS fires `keyboardWill*` (so layout can move with the keyboard);
 * Android only fires `keyboardDid*`. The app runs edge-to-edge on Android
 * (app.json `edgeToEdgeEnabled`), so the window is NOT resized when the
 * keyboard opens — screens must make room themselves using `height`.
 */
export function useKeyboard() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, (e: KeyboardEvent) => setHeight(e.endCoordinates?.height ?? 0));
    const hide = Keyboard.addListener(hideEvt, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return { visible: height > 0, height };
}
