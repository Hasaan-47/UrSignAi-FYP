/**
 * Glyph — small control icons (back, chevron, close, send…), now backed by
 * Phosphor so they match the rest of the icon set. Kept as a thin alias so
 * existing call sites keep working; new code should use <Icon> from ./Icon.
 */
import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { ArrowRight, ArrowUp, CaretLeft, CaretRight, Check, Play, Stop, X } from 'phosphor-react-native';

export type GlyphName = 'back' | 'chevron' | 'arrow-right' | 'arrow-up' | 'close' | 'play' | 'stop' | 'check';

const MAP = {
  back: CaretLeft,
  chevron: CaretRight,
  'arrow-right': ArrowRight,
  'arrow-up': ArrowUp,
  close: X,
  play: Play,
  stop: Stop,
  check: Check,
} as const;

type Props = {
  name: GlyphName;
  size?: number;
  color?: string;
  /** Kept for API compatibility; heavier strokes map to Phosphor "bold". */
  weight?: number;
  style?: ViewStyle;
};

export function Glyph({ name, size = 16, color = '#0F172A', weight = 1.75, style }: Props) {
  const Cmp = MAP[name];
  const filled = name === 'play' || name === 'stop';
  return (
    <View style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Cmp size={size} color={color} weight={filled ? 'fill' : weight >= 2 ? 'bold' : 'regular'} />
    </View>
  );
}

/** Small round button that frames a Glyph — back buttons, close buttons. */
export function GlyphButtonFrame({ children, dark = false, size = 40 }: { children: React.ReactNode; dark?: boolean; size?: number }) {
  return (
    <View
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: size / 2 },
        dark ? styles.frameDark : styles.frameLight,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  frameLight: { backgroundColor: '#FFFFFF', borderColor: '#E4E8EE' },
  frameDark: { backgroundColor: 'rgba(15,23,42,0.55)', borderColor: 'rgba(255,255,255,0.16)' },
});
