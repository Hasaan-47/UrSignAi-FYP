/**
 * Shared motion primitives (Reanimated 4). Every screen uses these so the app
 * moves with one rhythm. All of them honour the OS "Reduce Motion" setting
 * (ReduceMotion.System): entrances become instant, loops stop.
 *
 *  <Enter index={i}>      — fade + 12px rise on first mount, 50ms stagger
 *  <Pop>                  — spring scale-in for results / success / new chips
 *  <ProgressFill value>   — bar that fills from 0 (transform only)
 *  <PulseRing active>     — soft expanding ring behind a recording button
 *  haptic.*               — expo-haptics, no-op on web
 */
import React, { useEffect } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Motion } from '@/constants/theme';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Entrance used for sections/cards: fade + 12px rise on first mount, staggered by index. */
export function Enter({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(
      Math.min(index, 8) * Motion.stagger,
      withTiming(1, { duration: Motion.enter, easing: EASE_OUT, reduceMotion: ReduceMotion.System }),
    ));
  }, [index, t]);
  const a = useAnimatedStyle(() => ({ opacity: t.get(), transform: [{ translateY: (1 - t.get()) * 12 }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** Spring scale-in for rare, meaningful moments (results, completion, new chips). */
export function Pop({
  children,
  style,
  delay = 0,
  from = 0.92,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  from?: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withSpring(1, { damping: 14, stiffness: 180, mass: 1, reduceMotion: ReduceMotion.System })));
  }, [delay, t]);
  const a = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.get() * 1.6),
    transform: [{ scale: from + (1 - from) * t.get() }],
  }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** Smooth re-layout when siblings are added/removed (native only — buggy on web). */
export const layoutSpring =
  Platform.OS === 'web' ? undefined : LinearTransition.springify().damping(20).stiffness(220).reduceMotion(ReduceMotion.System);
export { Animated };

/** Progress bar that fills from 0 → value (0..1) with an ease-out, using scaleX. */
export function ProgressFill({
  value,
  color,
  track = 'rgba(15,23,42,0.08)',
  height = 6,
  delay = 150,
  style,
}: {
  value: number;
  color: string;
  track?: string;
  height?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = Math.max(0, Math.min(1, value || 0));
  const progress = useSharedValue(0);

  useEffect(() => {
    const t = setTimeout(() => {
      progress.set(withTiming(v, { duration: 600, easing: EASE_OUT, reduceMotion: ReduceMotion.System }));
    }, delay);
    return () => clearTimeout(t);
  }, [v, delay, progress]);

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));

  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }, style]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: height / 2, transformOrigin: 'left' } as any, fill]}
      />
    </View>
  );
}

/** Soft expanding ring for "recording / live" state. */
export function PulseRing({ active, size, color }: { active: boolean; size: number; color: string }) {
  const t = useSharedValue(0);

  useEffect(() => {
    if (active) {
      t.set(0);
      t.set(withRepeat(withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }), -1, false));
    } else {
      cancelAnimation(t);
      t.set(withTiming(0, { duration: 150 }));
    }
  }, [active, t]);

  const ring = useAnimatedStyle(() => ({
    opacity: active ? 0.55 * (1 - t.get()) : 0,
    transform: [{ scale: 1 + t.get() * 0.45 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color },
        ring,
      ]}
    />
  );
}

/** Pulsing dots for "thinking…" indicators. */
export function TypingDots({ color, size = 6 }: { color: string; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: size * 0.7, alignItems: 'center' }}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} color={color} size={size} />
      ))}
    </View>
  );
}

function Dot({ index, color, size }: { index: number; color: string; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      t.set(withRepeat(withTiming(1, { duration: 500, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), -1, true));
    }, index * 160);
    return () => {
      clearTimeout(timer);
      cancelAnimation(t);
    };
  }, [index, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + t.get() * 0.65, transform: [{ translateY: -t.get() * 3 }] }));
  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

/** Haptics — only for meaningful moments (Apple: causality, harmony, utility). */
const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
export const haptic = {
  tap: () => isNative && Haptics.selectionAsync().catch(() => {}),
  press: () => isNative && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  record: () => isNative && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  success: () => isNative && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warning: () => isNative && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
  error: () => isNative && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};
