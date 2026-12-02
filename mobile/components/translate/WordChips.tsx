import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { HandWaving, X } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Feature, Theme } from '@/constants/theme';
import { Animated, Pop, layoutSpring } from '@/components/ui/Motion';
import { Radius } from '../../constants/app-theme';

export interface DetectedChip {
  id: string;
  word: string;
  urdu: string;
  english: string;
  confidence: number;
  level: 'green' | 'amber';
}

interface WordChipsProps {
  chips: DetectedChip[];
  onDeleteChip: (id: string) => void;
  onClearAll?: () => void;
}

export default function WordChips({ chips, onDeleteChip, onClearAll }: WordChipsProps) {
  if (chips.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Icon as={HandWaving} size="md" color={Theme.onCameraMuted} weight="duotone" />
        <Text style={styles.emptyText}>Perform a sign — detected words will appear here</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Detected Sign Tokens ({chips.length})</Text>
        {onClearAll && chips.length > 1 && (
          <TouchableOpacity onPress={onClearAll} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear all detected signs">
            <Text style={styles.clearText}>Clear all</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {chips.map((chip, index) => {
          const isAmber = chip.level === 'amber';
          return (
            <Animated.View key={chip.id} layout={layoutSpring}>
            <Pop
              from={0.85}
              style={[
                styles.chip,
                isAmber ? styles.chipAmber : styles.chipGreen,
              ]}
            >
              <View style={styles.indexBadge}>
                <Text style={styles.indexText}>{index + 1}</Text>
              </View>

              <View style={styles.chipBody}>
                <Text style={styles.urduText}>{chip.urdu}</Text>
                <Text style={styles.englishText}>{chip.english}</Text>
              </View>

              <TouchableOpacity
                onPress={() => onDeleteChip(chip.id)}
                style={styles.deleteButton}
                hitSlop={12}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${chip.english}`}
              >
                <Icon as={X} size={12} weight="bold" color={isAmber ? Theme.accentAmber : Feature.voice.to} />
              </TouchableOpacity>
            </Pop>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 4 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.onCameraMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  clearText: { fontSize: 13, fontWeight: '600', color: '#FCA5A5' },
  scrollContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    gap: 8,
  },
  chipGreen: { backgroundColor: Feature.voice.tint, borderColor: Theme.primarySoft },
  chipAmber: { backgroundColor: Theme.accentAmberLight, borderColor: '#FDE7B0' },
  indexBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Theme.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: { fontSize: 11, fontWeight: '700', color: Theme.textSecondary, fontVariant: ['tabular-nums'] },
  chipBody: { alignItems: 'flex-start' },
  urduText: { fontSize: 16, fontWeight: '700', color: Theme.textPrimary },
  englishText: { fontSize: 12, fontWeight: '500', color: Theme.textSecondary },
  deleteButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  emptyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.cameraGlassBorder,
    borderStyle: 'dashed',
    marginVertical: 4,
  },
  emptyText: { fontSize: 13, fontWeight: '500', color: Theme.onCameraMuted },
});
