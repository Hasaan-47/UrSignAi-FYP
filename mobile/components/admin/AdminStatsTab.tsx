import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BookOpenText,
  ChartBar,
  CheckCircle,
  Fire,
  Stack,
  Users,
  WarningCircle,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Enter } from '@/components/ui/Motion';
import { Palette, Theme } from '@/constants/theme';
import type { AdminStats } from '@/services/adminApi';

type Props = {
  stats: AdminStats | null;
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  bottomPad: number;
};

export default function AdminStatsTab({
  stats,
  loading,
  refreshing,
  onRefresh,
  bottomPad,
}: Props) {
  if (loading && !stats) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Theme.primary} />
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }

  if (!stats) return null;

  const categories = Object.entries(stats.signs.by_category).sort((a, b) => b[1] - a[1]);

  return (
    <ScrollView
      contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 24 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Theme.primary}
          colors={[Theme.primary]}
        />
      }
    >
      {/* Hero KPI Row */}
      <Enter index={0} style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { borderLeftColor: Theme.primary }]}>
          <View style={styles.kpiTop}>
            <Icon as={Users} size={18} color={Theme.primary} weight="duotone" />
            <Text style={styles.kpiLabel}>Total Users</Text>
          </View>
          <Text style={styles.kpiVal}>{stats.users.total}</Text>
          <Text style={styles.kpiSub}>
            {stats.users.students} students · {stats.users.admins} admin
          </Text>
        </View>

        <View style={[styles.kpiCard, { borderLeftColor: Palette.indigo600 }]}>
          <View style={styles.kpiTop}>
            <Icon as={BookOpenText} size={18} color={Palette.indigo600} weight="duotone" />
            <Text style={styles.kpiLabel}>Sign Videos</Text>
          </View>
          <Text style={styles.kpiVal}>{stats.signs.total}</Text>
          <Text style={styles.kpiSub}>
            {stats.signs.learning_eligible} learning · {stats.signs.verified_tested} verified
          </Text>
        </View>
      </Enter>

      {/* Secondary Metrics Strip */}
      <Enter index={1} style={styles.stripCard}>
        <View style={styles.stripCell}>
          <Icon as={CheckCircle} size={18} color={Theme.primary} weight="fill" />
          <Text style={styles.stripVal}>{stats.users.active}</Text>
          <Text style={styles.stripLbl}>Active Users</Text>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <Icon as={Stack} size={18} color={Palette.indigo600} weight="fill" />
          <Text style={styles.stripVal}>{stats.learning.total_levels}</Text>
          <Text style={styles.stripLbl}>Levels</Text>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <Icon as={Fire} size={18} color={Palette.orange500} weight="fill" />
          <Text style={styles.stripVal}>{stats.learning.total_attempts}</Text>
          <Text style={styles.stripLbl}>Attempts</Text>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <Icon as={ChartBar} size={18} color={Theme.accentAmber} weight="fill" />
          <Text style={styles.stripVal}>{stats.users.new_last_7_days}</Text>
          <Text style={styles.stripLbl}>New (7d)</Text>
        </View>
      </Enter>

      {/* Most-Failed Signs */}
      <Enter index={2} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Icon as={WarningCircle} size={18} color={Theme.danger} weight="duotone" />
          <Text style={styles.sectionTitle}>Most-Failed Signs (Top 5)</Text>
        </View>

        <View style={styles.card}>
          {stats.learning.most_failed_signs.length === 0 ? (
            <Text style={styles.emptyNote}>No failed attempts recorded yet.</Text>
          ) : (
            stats.learning.most_failed_signs.map((item, idx) => {
              const highFail = item.failure_rate_percent >= 80;
              return (
                <View
                  key={item.sign_id}
                  style={[
                    styles.failRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Theme.border },
                  ]}
                >
                  <View style={styles.failTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.failLabel} numberOfLines={1}>
                        {idx + 1}. {item.label}
                      </Text>
                      <Text style={styles.failMeta}>
                        {item.failed_attempts} failed of {item.total_attempts} attempts
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.rateBadge,
                        { backgroundColor: highFail ? Theme.dangerLight : Theme.warningLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rateText,
                          { color: highFail ? Theme.danger : Theme.warning },
                        ]}
                      >
                        {item.failure_rate_percent}%
                      </Text>
                    </View>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${Math.min(item.failure_rate_percent, 100)}%`,
                          backgroundColor: highFail ? Theme.danger : Theme.warning,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </Enter>

      {/* Signs by Category */}
      <Enter index={3} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Icon as={BookOpenText} size={18} color={Theme.primary} weight="duotone" />
          <Text style={styles.sectionTitle}>Signs by Category ({categories.length})</Text>
        </View>
        <View style={styles.catWrap}>
          {categories.map(([cat, count]) => (
            <View key={cat} style={styles.catChip}>
              <Text style={styles.catName}>{cat}</Text>
              <View style={styles.catCountPill}>
                <Text style={styles.catCount}>{count}</Text>
              </View>
            </View>
          ))}
        </View>
      </Enter>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: Theme.textMuted, fontSize: 13 },
  scroll: { paddingHorizontal: 16, paddingTop: 14 },

  kpiGrid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: Theme.surface,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: Theme.border,
    borderLeftWidth: 4,
    ...Theme.cardShadow,
  },
  kpiTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: Theme.textSecondary },
  kpiVal: {
    fontSize: 28,
    fontWeight: '800',
    color: Theme.textPrimary,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  kpiSub: { fontSize: 11.5, color: Theme.textMuted, marginTop: 4 },

  stripCard: {
    flexDirection: 'row',
    backgroundColor: Theme.surface,
    borderRadius: 18,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Theme.border,
    marginBottom: 18,
    ...Theme.cardShadow,
  },
  stripCell: { flex: 1, alignItems: 'center', gap: 3 },
  stripDivider: { width: StyleSheet.hairlineWidth, backgroundColor: Theme.border, marginVertical: 4 },
  stripVal: { fontSize: 18, fontWeight: '800', color: Theme.textPrimary, fontVariant: ['tabular-nums'] },
  stripLbl: { fontSize: 11, color: Theme.textMuted, fontWeight: '600' },

  section: { marginBottom: 18 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Theme.textPrimary },

  card: {
    backgroundColor: Theme.surface,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Theme.border,
    ...Theme.cardShadow,
  },
  emptyNote: { color: Theme.textMuted, fontSize: 13, paddingVertical: 16, textAlign: 'center' },
  failRow: { paddingVertical: 12 },
  failTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 7 },
  failLabel: { fontSize: 14, fontWeight: '700', color: Theme.textPrimary },
  failMeta: { fontSize: 12, color: Theme.textMuted, marginTop: 1 },
  rateBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  rateText: { fontSize: 12, fontWeight: '700' },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 3 },

  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
  },
  catName: { fontSize: 13, fontWeight: '600', color: Theme.textPrimary },
  catCountPill: {
    backgroundColor: Theme.primaryLight,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  catCount: { fontSize: 12, fontWeight: '700', color: Theme.primary },
});
