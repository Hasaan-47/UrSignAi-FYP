import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ClockCounterClockwise, SealCheck, Sparkle, WarningCircle } from 'phosphor-react-native';
import { Palette, Theme } from '@/constants/theme';
import { Icon } from '@/components/ui/Icon';
import { masteryKind } from '../services/learningApi';

const CONFIG = {
  mastered: { label: 'Mastered', icon: SealCheck, fg: Theme.success, bg: Theme.successLight },
  decaying: { label: 'Review soon', icon: ClockCounterClockwise, fg: Theme.warning, bg: Theme.warningLight },
  weak: { label: 'Needs work', icon: WarningCircle, fg: Palette.rose600, bg: Palette.rose50 },
  new: { label: 'New', icon: Sparkle, fg: Palette.violet600, bg: Palette.violet50 },
};

/** Mastery status: icon + label (never colour alone). */
export default function MasteryPill({ status }: { status?: string | null }) {
  const cfg = CONFIG[masteryKind(status)];
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]} accessibilityLabel={cfg.label}>
      <Icon as={cfg.icon} size="xs" color={cfg.fg} weight="fill" />
      <Text style={[styles.text, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  text: { fontSize: 12, fontWeight: '600' },
});
