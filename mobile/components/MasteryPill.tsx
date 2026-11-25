import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColors, Radius } from '../constants/app-theme';
import { masteryKind } from '../services/learningApi';

const CONFIG = {
  mastered: {
    label: 'Mastered',
    icon: 'checkmark-circle' as const,
    color: AppColors.primary,
    bg: AppColors.primaryLight,
  },
  decaying: {
    label: 'Review soon',
    icon: 'time' as const,
    color: AppColors.accentDark,
    bg: AppColors.accentLight,
  },
  weak: {
    label: 'Needs work',
    icon: 'alert-circle' as const,
    color: AppColors.danger,
    bg: AppColors.dangerLight,
  },
  new: {
    label: 'New',
    icon: 'sparkles' as const,
    color: AppColors.textSecondary,
    bg: AppColors.surfaceMuted,
  },
};

export default function MasteryPill({ status }: { status?: string | null }) {
  const cfg = CONFIG[masteryKind(status)];
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
      <Ionicons name={cfg.icon} size={12} color={cfg.color} />
      <Text style={[styles.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  text: { fontSize: 11, fontWeight: '800' },
});