/**
* useSignSession.ts — Step 5c (reviewed + fixed version)
* State machine: idle -> running -> finishing -> (reset) -> idle
*/
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { CameraView } from 'expo-camera';
import { translateClip } from '../services/translateApi';
import { DetectedChip } from '../components/translate/WordChips';

export type SessionState = 'idle' | 'running' | 'finishing';

export interface SignSessionControls {
 sessionState: SessionState;
 chips: DetectedChip[];
 slotIndex: number;
 consecutiveEmpty: number;
 pendingCount: number;
 lastFeedback: string | null;
 startSession: (cameraRef: RefObject<CameraView | null>) => void;
 stopSession: () => void;
 deleteChip: (id: string) => void;
 clearAll: () => void;
 reset: () => void;
}

const CLIP_DURATION_MS = 2500;
const GAP_MS = 150;
const EMPTY_STOP_AFTER_FIRST_SIGN = 4; // 4 empty clips after sign -> auto finish
const EMPTY_STOP_BEFORE_FIRST_SIGN = 6; // 6 empty clips patience at start
const MAX_SESSION_SLOTS = 30; // safety ceiling (~75 s)

interface SlotChip {
 slot: number;
 chip: DetectedChip;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Best-effort delete of the recorded clip from the phone cache (works on old + new expo-file-system API). */
function deleteClip(uri: string) {
 try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const FS = require('expo-file-system');
  if (FS.File) {
   new FS.File(uri).delete();
  } else if (FS.deleteAsync) {
   const p = FS.deleteAsync(uri, { idempotent: true });
   if (p && p.catch) p.catch(() => {});
  }
 } catch {
  /* ignore — cleanup is best effort */
 }
}

export function useSignSession(): SignSessionControls {
 const [sessionState, setSessionState] = useState<SessionState>('idle');
 const [slotChips, setSlotChips] = useState<SlotChip[]>([]);
 const [slotIndex, setSlotIndex] = useState(0);
 const [consecutiveEmpty, setConsecutiveEmpty] = useState(0);
 const [pendingCount, setPendingCount] = useState(0);
 const [lastFeedback, setLastFeedback] = useState<string | null>(null);

 const cameraHolderRef = useRef<RefObject<CameraView | null> | null>(null);
 const isRunningRef = useRef(false);
 const sessionIdRef = useRef(0);
 const consecutiveEmptyRef = useRef(0);
 const slotCountRef = useRef(0);
 const detectedAnyRef = useRef(false);
 const pendingRef = useRef(0);
 const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

 const clearStopTimer = () => {
  if (stopTimerRef.current) {
   clearTimeout(stopTimerRef.current);
   stopTimerRef.current = null;
  }
 };

 const stopCameraRecording = () => {
  try {
   cameraHolderRef.current?.current?.stopRecording();
  } catch {
   /* ignore */
  }
 };

 const registerEmpty = useCallback(() => {
  consecutiveEmptyRef.current += 1;
  setConsecutiveEmpty(consecutiveEmptyRef.current);
  const limit = detectedAnyRef.current ? EMPTY_STOP_AFTER_FIRST_SIGN : EMPTY_STOP_BEFORE_FIRST_SIGN;
  if (isRunningRef.current && consecutiveEmptyRef.current >= limit) {
   isRunningRef.current = false;
   stopCameraRecording();
   setSessionState('finishing');
  }
 }, []);

 const processClip = useCallback(
  async (videoUri: string, slot: number, sessionId: number) => {
   pendingRef.current += 1;
   setPendingCount(pendingRef.current);

   try {
    const result = await translateClip(videoUri);
    if (sessionId !== sessionIdRef.current) return; // old session, ignore

    if (result.status === 'ok' && result.word && result.urdu) {
     const chip: DetectedChip = {
      id: `slot_${slot}_${result.word}_${Date.now()}`,
      word: result.word,
      urdu: result.urdu,
      english: result.english || result.word,
      confidence: result.confidence,
      level: result.level || 'green',
     };
     detectedAnyRef.current = true;
     consecutiveEmptyRef.current = 0;
     setConsecutiveEmpty(0);
     setLastFeedback(`✓ Captured: ${result.english || result.word} (${result.urdu})`);
     // keep chips in SLOT order, no matter which response comes back first
     setSlotChips((prev) => [...prev, { slot, chip }].sort((a, b) => a.slot - b.slot));
    } else {
     if (result.reason === 'no_hands') {
      setLastFeedback('⚠ No hands detected in slot');
     } else if (result.reason === 'low_confidence') {
      setLastFeedback(`⚠ Unclear sign (${Math.round((result.confidence || 0) * 100)}% match)`);
     } else if (result.reason === 'not_in_vocab') {
      const topW = (result as any).top3?.[0]?.word || '';
      setLastFeedback(topW ? `⚠ Sign "${topW}" not in active vocab` : '⚠ Gesture not in vocabulary');
     } else {
      setLastFeedback('⚠ Gesture not recognized');
     }
     registerEmpty();
    }
   } catch {
    if (sessionId === sessionIdRef.current) registerEmpty();
   } finally {
    deleteClip(videoUri);
    if (sessionId === sessionIdRef.current) {
     pendingRef.current = Math.max(0, pendingRef.current - 1);
     setPendingCount(pendingRef.current);
    }
   }
  },
  [registerEmpty]
 );

 const runLoop = useCallback(
  async (sessionId: number) => {
   const holder = cameraHolderRef.current;

   while (isRunningRef.current && sessionId === sessionIdRef.current) {
    const camera = holder?.current;
    if (!camera) break;

    if (slotCountRef.current >= MAX_SESSION_SLOTS) {
     isRunningRef.current = false;
     break;
    }

    const slot = slotCountRef.current;
    slotCountRef.current += 1;
    setSlotIndex(slotCountRef.current);

    try {
     const recordPromise = camera.recordAsync({
      maxDuration: Math.ceil(CLIP_DURATION_MS / 1000),
     });

     stopTimerRef.current = setTimeout(() => {
      try {
       camera.stopRecording();
      } catch {
       /* ignore */
      }
     }, CLIP_DURATION_MS);

     const video = await recordPromise;
     clearStopTimer();

     if (sessionId !== sessionIdRef.current) {
      // session was reset / screen closed -> discard
      if (video?.uri) deleteClip(video.uri);
      break;
     }

     // NOTE: even if user tapped "Done", this last (partial) clip is still sent
     if (video?.uri) {
      processClip(video.uri, slot, sessionId); // fire-and-forget
     } else {
      registerEmpty();
     }
    } catch {
     clearStopTimer();
     isRunningRef.current = false;
     break;
    }

    if (isRunningRef.current) await sleep(GAP_MS);
   }

   if (sessionId === sessionIdRef.current) {
    setSessionState((prev) => (prev === 'running' ? 'finishing' : prev));
   }
  },
  [processClip, registerEmpty]
 );

 const startSession = useCallback(
  (cameraRef: RefObject<CameraView | null>) => {
   if (isRunningRef.current) return;

   sessionIdRef.current += 1;
   const sessionId = sessionIdRef.current;

   setSlotChips([]);
   setSlotIndex(0);
   setConsecutiveEmpty(0);
   setPendingCount(0);
   setLastFeedback(null);
   consecutiveEmptyRef.current = 0;
   slotCountRef.current = 0;
   detectedAnyRef.current = false;
   pendingRef.current = 0;

   cameraHolderRef.current = cameraRef;
   isRunningRef.current = true;
   setSessionState('running');
   runLoop(sessionId);
  },
  [runLoop]
 );

 const stopSession = useCallback(() => {
  if (!isRunningRef.current) return;
  isRunningRef.current = false;
  setSessionState('finishing');
  stopCameraRecording(); // loop will still send the last partial clip
 }, []);

 const deleteChip = useCallback((id: string) => {
  setSlotChips((prev) => prev.filter((s) => s.chip.id !== id));
 }, []);

 const clearAll = useCallback(() => {
  setSlotChips([]);
  consecutiveEmptyRef.current = 0;
  setConsecutiveEmpty(0);
 }, []);

 /** Back to idle for real — this is what "New Session" must call. */
 const reset = useCallback(() => {
  sessionIdRef.current += 1; // any in-flight responses become stale
  isRunningRef.current = false;
  clearStopTimer();
  stopCameraRecording();

  consecutiveEmptyRef.current = 0;
  slotCountRef.current = 0;
  detectedAnyRef.current = false;
  pendingRef.current = 0;

  setSlotChips([]);
  setSlotIndex(0);
  setConsecutiveEmpty(0);
  setPendingCount(0);
  setSessionState('idle');
 }, []);

 // Leaving the screen (back button, gesture, hardware back) must stop everything
 useEffect(() => {
  return () => {
   sessionIdRef.current += 1;
   isRunningRef.current = false;
   clearStopTimer();
   stopCameraRecording();
  };
 }, []);

 const chips = useMemo(() => slotChips.map((s) => s.chip), [slotChips]);

 return {
  sessionState,
  chips,
  slotIndex,
  consecutiveEmpty,
  pendingCount,
  lastFeedback,
  startSession,
  stopSession,
  deleteChip,
  clearAll,
  reset,
 };
}
