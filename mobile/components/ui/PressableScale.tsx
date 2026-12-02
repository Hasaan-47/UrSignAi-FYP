/**
 * PressableScale — Apple-style press feedback.
 *
 * From "Designing Fluid Interfaces": respond on press-DOWN (not release),
 * use a critically damped spring so the motion is interruptible and starts
 * from the current value, and never block input during the animation.
 * Scale stays within 0.96–1 so layout bounds never shift.
 */
import React, { useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';

const OUTER_KEYS = new Set([
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf',
  'width', 'minWidth', 'maxWidth',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'marginStart', 'marginEnd',
  'position', 'top', 'bottom', 'left', 'right', 'zIndex',
]);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Pressed scale. Cards ~0.98, buttons ~0.96. */
  scaleTo?: number;
  children?: React.ReactNode;
};

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => (reduceMotion = !!v))
  .catch(() => {});

export function PressableScale({ style, scaleTo = 0.97, children, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const to = (s: number, o: number) => {
    if (reduceMotion) {
      // Reduced motion: no scaling, just a quick opacity cross-fade.
      Animated.timing(opacity, { toValue: o, duration: 100, useNativeDriver: true }).start();
      return;
    }
    // Critically damped spring (no overshoot), response ≈ 0.3s.
    Animated.spring(scale, { toValue: s, useNativeDriver: true, stiffness: 420, damping: 40, mass: 1 }).start();
  };

  // Layout props (flex, margins, width, absolute position…) must live on the outer
  // Pressable — that's the element the parent lays out. Visual props stay inside.
  const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
  const outer: ViewStyle = {};
  const inner: ViewStyle = {};
  for (const [k, v] of Object.entries(flat)) {
    (OUTER_KEYS.has(k) ? outer : inner)[k as keyof ViewStyle] = v as any;
  }
  if (outer.flex != null || outer.flexGrow != null || outer.width != null || outer.alignSelf === 'stretch') {
    inner.flexGrow = 1;
  }

  return (
    <Pressable
      {...rest}
      style={outer}
      disabled={disabled}
      onPressIn={(e) => {
        to(scaleTo, 0.7);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1, 1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[inner, { transform: [{ scale }], opacity }, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}
