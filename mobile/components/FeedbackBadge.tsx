import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle, WarningCircle, XCircle } from 'phosphor-react-native';
import { Palette, Theme } from '@/constants/theme';
import { Icon } from '@/components/ui/Icon';

interface FeedbackBadgeProps {
  band: 'green' | 'amber' | 'red';
  confidence: number; // 0-1
}

const BAND_CONFIG = {
  green: { label: 'Great work!', icon: CheckCircle, fg: Theme.success, bg: Theme.successLight },
  amber: { label: 'Close — try again', icon: WarningCircle, fg: Theme.warning, bg: Theme.warningLight },
  red: { label: 'Not quite yet', icon: XCircle, fg: Palette.rose600, bg: Palette.rose50 },
};

export default function FeedbackBadge({ band, confidence }: FeedbackBadgeProps) {
  const config = BAND_CONFIG[band];
  const confidencePercent = Math.round(confidence * 100);

  return (
    <View style={[styles.container, { backgroundColor: config.bg }]} accessibilityLabel={`${config.label}, ${confidencePercent}% confident`}>
      <Icon as={config.icon} size="lg" color={config.fg} weight="fill" />
      <View>
        <Text style={[styles.label, { color: config.fg }]}>{config.label}</Text>
        <Text style={styles.confidence}>{confidencePercent}% confident</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginVertical: 8,
  },
  label: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  confidence: { fontSize: 13, color: Theme.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
});
