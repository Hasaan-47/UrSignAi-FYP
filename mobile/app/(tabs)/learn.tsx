import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColors, FontSize, Radius, Spacing, Shadow } from '../../constants/app-theme';
import {
  getLevels,
  getRecommendations,
  formatWord,
  isSignDone,
  Level,
  LevelSign,
  Recommendations,
  RecommendationItem,
} from '../../services/learningApi';

const MINT_BORDER = '#BFE8D4';

type RecItem = RecommendationItem & { kind: 'due' | 'weak' };

export default function LearnScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [levels, setLevels] = useState<Level[]>([]);
  const [recs, setRecs] = useState<Recommendations | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      // Levels zaroori hain; recommendations fail ho jayein to bhi roadmap dikhao
      const [lv, rc] = await Promise.all([
        getLevels(),
        getRecommendations().catch(() => null),
      ]);
      setLevels(lv);
      setRecs(rc);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load your learning path.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Challenge se wapas aate hi progress refresh ho jaye
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // sign_id -> {sign, level}, taake recommendations ko video mil sake
  const signIndex = useMemo(() => {
    const map = new Map<string, { sign: LevelSign; level: Level }>();
    levels.forEach((level) => level.signs.forEach((sign) => map.set(sign.id, { sign, level })));
    return map;
  }, [levels]);

  const recItems: RecItem[] = useMemo(() => {
    if (!recs) return [];
    const seen = new Set<string>();
    const out: RecItem[] = [];
    recs.due_for_review.forEach((r) => {
      if (!seen.has(r.sign_id)) {
        seen.add(r.sign_id);
        out.push({ ...r, kind: 'due' });
      }
    });
    recs.weak_signs.forEach((r) => {
      if (!seen.has(r.sign_id)) {
        seen.add(r.sign_id);
        out.push({ ...r, kind: 'weak' });
      }
    });
    return out.slice(0, 4);
  }, [recs]);

  const totalSigns = levels.reduce((n, l) => n + l.signs.length, 0);
  const masteredSigns = levels.reduce((n, l) => n + l.signs.filter(isSignDone).length, 0);

  const openChallenge = (sign: LevelSign, level: Level) => {
    router.push({
      pathname: '/learn/challenge',
      params: {
        signId: sign.id,
        word: sign.word,
        videoUrl: sign.video_url,
        levelId: level.id,
      },
    });
  };

  const openLevel = (level: Level) => {
    if (level.status === 'locked') return;
    router.push({ pathname: '/learn/[levelId]', params: { levelId: level.id } });
  };

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={AppColors.primary} />
        <Text style={styles.centerText}>Loading your learning path...</Text>
      </View>
    );
  }

  if (error && levels.length === 0) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingHorizontal: Spacing.lg }]}>
        <Ionicons name="cloud-offline-outline" size={44} color={AppColors.textMuted} />
        <Text style={styles.errorTitle}>Couldn't load levels</Text>
        <Text style={styles.centerText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => load()} activeOpacity={0.85}>
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.md,
        paddingHorizontal: Spacing.md,
        paddingBottom: insets.bottom + 110,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          tintColor={AppColors.primary}
          colors={[AppColors.primary]}
        />
      }
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Learn PSL</Text>
          <Text style={styles.subtitle}>Level by level, sign by sign</Text>
        </View>
        <View style={styles.progressPill}>
          <Ionicons name="ribbon" size={14} color={AppColors.primary} />
          <Text style={styles.progressPillText}>
            {masteredSigns}/{totalSigns} mastered
          </Text>
        </View>
      </View>

      {/* Recommendations */}
      {recItems.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Practice these next</Text>
          {recItems.map((item) => {
            const found = signIndex.get(item.sign_id);
            const isDue = item.kind === 'due';
            return (
              <TouchableOpacity
                key={item.sign_id}
                style={[styles.recCard, !found && { opacity: 0.55 }]}
                activeOpacity={0.85}
                disabled={!found}
                onPress={() => found && openChallenge(found.sign, found.level)}
              >
                <View
                  style={[
                    styles.recIcon,
                    { backgroundColor: isDue ? AppColors.blueLight : AppColors.accentLight },
                  ]}
                >
                  <Ionicons
                    name={isDue ? 'alarm' : 'trending-down'}
                    size={18}
                    color={isDue ? AppColors.blue : AppColors.accentDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recWord}>{formatWord(item.word)}</Text>
                  <Text style={styles.recReason}>
                    {isDue ? 'Due for review' : 'Needs more practice'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={AppColors.textMuted} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Levels */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your levels</Text>
        {levels.map((level) => {
          const locked = level.status === 'locked';
          const completed = level.status === 'completed';
          const total = level.signs.length;
          const done = level.signs.filter(isSignDone).length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          return (
            <TouchableOpacity
              key={level.id}
              style={[styles.levelCard, locked && styles.levelCardLocked]}
              activeOpacity={locked ? 1 : 0.85}
              onPress={() => openLevel(level)}
            >
              <View
                style={[
                  styles.levelBadge,
                  completed && { backgroundColor: AppColors.primary },
                  locked && { backgroundColor: AppColors.border },
                ]}
              >
                {locked ? (
                  <Ionicons name="lock-closed" size={18} color={AppColors.textMuted} />
                ) : completed ? (
                  <Ionicons name="checkmark" size={22} color="#FFFFFF" />
                ) : (
                  <Text style={styles.levelBadgeText}>{level.level_number}</Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.levelTitle, locked && { color: AppColors.textMuted }]} numberOfLines={1}>
                  {level.title}
                </Text>
                <Text style={styles.levelMeta}>
                  {locked
                    ? 'Finish the previous level to unlock'
                    : `${done} of ${total} signs mastered`}
                </Text>
                {!locked && (
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${pct}%` }]} />
                  </View>
                )}
              </View>

              {!locked && <Ionicons name="chevron-forward" size={18} color={AppColors.textMuted} />}
            </TouchableOpacity>
          );
        })}

        {levels.length === 0 && (
          <Text style={styles.centerText}>No levels yet. Pull down to refresh.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.background,
    gap: 10,
  },
  centerText: { color: AppColors.textSecondary, fontSize: FontSize.sm, textAlign: 'center' },
  errorTitle: { color: AppColors.textPrimary, fontSize: FontSize.md, fontWeight: '800' },
  retryBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AppColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  retryText: { color: '#FFFFFF', fontWeight: '800', fontSize: FontSize.sm },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: { color: AppColors.textPrimary, fontSize: FontSize.xl, fontWeight: '900' },
  subtitle: { color: AppColors.textSecondary, fontSize: FontSize.sm, marginTop: 2 },
  progressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.primaryLight,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  progressPillText: { color: AppColors.primary, fontSize: 12, fontWeight: '800' },

  section: { marginTop: Spacing.md },
  sectionTitle: {
    color: AppColors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },

  recCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
  },
  recIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recWord: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '800' },
  recReason: { color: AppColors.textSecondary, fontSize: 12, marginTop: 2 },

  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 12,
    shadowColor: Shadow.color,
    shadowOpacity: 0.05,
    shadowRadius: Shadow.radius,
    shadowOffset: Shadow.offset,
    elevation: 2,
  },
  levelCardLocked: {
    backgroundColor: AppColors.surfaceMuted,
    borderColor: AppColors.border,
    elevation: 0,
    shadowOpacity: 0,
  },
  levelBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: AppColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: { color: AppColors.primary, fontSize: FontSize.md, fontWeight: '900' },
  levelTitle: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '800' },
  levelMeta: { color: AppColors.textSecondary, fontSize: 12, marginTop: 2 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: AppColors.surfaceMuted,
    overflow: 'hidden',
    marginTop: 10,
  },
  fill: { height: '100%', borderRadius: 3, backgroundColor: AppColors.primary },
});