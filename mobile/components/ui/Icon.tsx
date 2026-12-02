/**
 * UrSignAI icon system — one family (Phosphor), one stroke weight.
 *
 * Rules (ui-ux-pro-max + Apple HIG):
 *  - Use `regular` weight everywhere; `fill` only for the selected tab / active state.
 *  - Sizes come from IconSize tokens (14/16/20/24/28).
 *  - Decorative icons next to visible text are hidden from screen readers
 *    (the default here). Icon-only buttons must pass `label`.
 *
 * Usage:
 *   import { Icon } from '@/components/ui/Icon';
 *   import { BookOpenText } from 'phosphor-react-native';
 *   <Icon as={BookOpenText} size="md" color={Theme.primary} />
 *   <IconTile as={BookOpenText} tone="emerald" />
 */
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import type { Icon as PhosphorIcon, IconWeight } from 'phosphor-react-native';
import { IconSize, Palette, Theme } from '@/constants/theme';

type SizeToken = keyof typeof IconSize;

type IconProps = {
  as: PhosphorIcon;
  size?: SizeToken | number;
  color?: string;
  weight?: IconWeight;
  /** Accessible name — only for meaningful standalone icons. */
  label?: string;
  style?: ViewStyle;
};

export function Icon({ as: Cmp, size = 'md', color = Theme.textSecondary, weight = 'regular', label, style }: IconProps) {
  const px = typeof size === 'number' ? size : IconSize[size];
  return (
    <View
      style={style}
      accessible={!!label}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      <Cmp size={px} color={color} weight={weight} />
    </View>
  );
}

export type IconTone = 'emerald' | 'indigo' | 'amber' | 'red' | 'slate' | 'violet' | 'blue' | 'rose' | 'teal';

export const TONES: Record<IconTone, { bg: string; fg: string }> = {
  emerald: { bg: Palette.emerald50, fg: Palette.emerald700 },
  indigo: { bg: Palette.indigo50, fg: Palette.indigo600 },
  amber: { bg: Palette.amber50, fg: Palette.amber700 },
  red: { bg: Palette.red50, fg: Palette.red600 },
  slate: { bg: Palette.slate100, fg: Palette.slate600 },
  violet: { bg: Palette.violet50, fg: Palette.violet600 },
  blue: { bg: Palette.blue50, fg: Palette.blue600 },
  rose: { bg: Palette.rose50, fg: Palette.rose600 },
  teal: { bg: Palette.teal50, fg: Palette.teal600 },
};

/**
 * Feature / list icon. No background box: the icon carries the colour on its
 * own, in Phosphor's duotone weight (a soft tinted fill inside the outline).
 * `size` is the footprint kept for layout alignment; the glyph scales with it.
 */
export function IconTile({
  as,
  tone = 'emerald',
  size = 40,
  iconSize = 'md',
  weight = 'regular',
  style,
}: {
  as: PhosphorIcon;
  tone?: IconTone;
  size?: number;
  iconSize?: SizeToken;
  weight?: IconWeight;
  style?: ViewStyle;
}) {
  const t = TONES[tone];
  const glyph = Math.max(IconSize[iconSize], Math.round(size * 0.62));
  return (
    <View style={[styles.tile, { width: size, height: size }, style]}>
      <Icon as={as} size={glyph} color={t.fg} weight={weight === 'regular' ? 'duotone' : weight} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
