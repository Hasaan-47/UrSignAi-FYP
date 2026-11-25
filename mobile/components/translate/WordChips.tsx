import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppColors, FontSize, Radius, Spacing } from '../../constants/app-theme';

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
        <Ionicons name="chatbubbles-outline" size={20} color={AppColors.textMuted} />
        <Text style={styles.emptyText}>Perform a sign — detected words will appear here</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Detected Sign Tokens ({chips.length})</Text>
        {onClearAll && chips.length > 1 && (
          <TouchableOpacity onPress={onClearAll} hitSlop={8}>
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
            <View
              key={chip.id}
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
                hitSlop={8}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={isAmber ? AppColors.accentDark : AppColors.primaryDark}
                />
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: AppColors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppColors.danger,
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 10,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  chipGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  chipAmber: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  indexBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontSize: 10,
    fontWeight: '800',
    color: AppColors.textSecondary,
  },
  chipBody: {
    alignItems: 'flex-start',
  },
  urduText: {
    fontSize: 15,
    fontWeight: '800',
    color: AppColors.textPrimary,
  },
  englishText: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.textSecondary,
  },
  deleteButton: {
    padding: 2,
    marginLeft: 2,
  },
  emptyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 18,
    paddingHorizontal: 16,
    backgroundColor: AppColors.surfaceMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: AppColors.border,
    borderStyle: 'dashed',
    marginVertical: 4,
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.textMuted,
  },
});
