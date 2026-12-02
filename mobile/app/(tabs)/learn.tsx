import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowClockwise, CaretRight, CheckCircle, ClockCounterClockwise, CloudSlash, GraduationCap, Lock, Target, Trophy,
} from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feature, Palette, Theme } from '@/constants/theme';
import { Icon, IconTile } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Enter, ProgressFill } from '@/components/ui/Motion';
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
        <ActivityIndicator size="large" color={Theme.primary} />
        <Text style={styles.centerText}>Loading your learning path…</Text>
      </View>
    );
  }

  if (error && levels.length === 0) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingHorizontal: 24 }]}>
        <IconTile as={CloudSlash} tone="slate" size={56} iconSize="lg" />
        <Text style={styles.errorTitle}>Couldn't load levels</Text>
        <Text style={styles.centerText}>{error}</Text>
        <PressableScale scaleTo={0.96} style={styles.retryBtn} onPress={() => load()} accessibilityRole="button" accessibilityLabel="Try again">
          <Icon as={ArrowClockwise} size="sm" color={Theme.textWhite} weight="bold" />
          <Text style={styles.retryText}>Try again</Text>
        </PressableScale>
      </View>
    );
  }

  const pctAll = totalSigns ? Math.round((masteredSigns / totalSigns) * 100) : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: insets.bottom + 110 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Theme.primary} colors={[Theme.primary]} />
      }
    >
      {/* Header */}
      <Enter index={0}>
        <Text style={styles.eyebrow}>Learning path</Text>
        <Text style={styles.title}>Learn PSL</Text>
        <Text style={styles.subtitle}>Level by level, sign by sign</Text>
      </Enter>

      {/* Overall progress */}
      <Enter index={1}>
        <LinearGradient colors={[Feature.learn.from, Feature.learn.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.summaryCard}>
          <View style={styles.summaryWatermark} pointerEvents="none">
            <Trophy size={120} color="rgba(255,255,255,0.10)" weight="fill" />
          </View>
          <View style={styles.summaryTop}>
            <Icon as={Trophy} size={26} color="#FFFFFF" weight="duotone" />
            <Text style={styles.summaryPct}>{pctAll}%</Text>
          </View>
          <Text style={styles.summaryValue}>
            {masteredSigns}
            <Text style={styles.summaryTotal}> / {totalSigns}</Text>
          </Text>
          <Text style={styles.summaryLabel}>signs mastered across all levels</Text>
          <ProgressFill value={pctAll / 100} color="#FFFFFF" track="rgba(255,255,255,0.25)" height={8} style={{ marginTop: 14 }} />
        </LinearGradient>
      </Enter>

      {/* Recommendations */}
      {recItems.length > 0 && (
        <Enter index={2} style={styles.section}>
          <Text style={styles.sectionTitle}>Practice these next</Text>
          <View style={styles.group}>
            {recItems.map((item, i) => {
              const found = signIndex.get(item.sign_id);
              const isDue = item.kind === 'due';
              return (
                <View key={item.sign_id}>
                  {i > 0 && <View style={styles.separator} />}
                  <PressableScale
                    scaleTo={0.98}
                    style={[styles.recRow, !found && { opacity: 0.55 }]}
                    disabled={!found}
                    onPress={() => found && openChallenge(found.sign, found.level)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatWord(item.word)}, ${isDue ? 'due for review' : 'needs more practice'}`}
                  >
                    <IconTile as={isDue ? ClockCounterClockwise : Target} tone={isDue ? 'amber' : 'rose'} size={32} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.recWord}>{formatWord(item.word)}</Text>
                      <Text style={[styles.recReason, { color: isDue ? Palette.amber700 : Palette.rose600 }]}>
                        {isDue ? 'Due for review' : 'Needs more practice'}
                      </Text>
                    </View>
                    <Icon as={CaretRight} size="sm" color={Theme.textMuted} />
                  </PressableScale>
                </View>
              );
            })}
          </View>
        </Enter>
      )}

      {/* Levels */}
      <View style={styles.section}>
        <Enter index={3}>
          <Text style={styles.sectionTitle}>Your levels</Text>
        </Enter>
        {levels.map((level, i) => {
          const locked = level.status === 'locked';
          const completed = level.status === 'completed';
          const active = !locked && !completed;
          const total = level.signs.length;
          const done = level.signs.filter(isSignDone).length;
          const pct = total > 0 ? done / total : 0;

          return (
            <Enter key={level.id} index={4 + i}>
              <PressableScale
                scaleTo={0.98}
                style={[styles.levelCard, active && styles.levelCardActive, locked && styles.levelCardLocked]}
                onPress={() => openLevel(level)}
                disabled={locked}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                accessibilityLabel={`Level ${level.level_number}, ${level.title.replace(/^Level\s*\d+:\s*/i, '')}, ${locked ? 'locked' : completed ? 'completed' : `${done} of ${total} signs mastered`}`}
              >
                {active && <View style={styles.activeAccent} />}
                <IconTile
                  as={locked ? Lock : completed ? CheckCircle : GraduationCap}
                  tone={locked ? 'slate' : completed ? 'emerald' : 'indigo'}
                  size={36}
                  weight={completed ? 'fill' : 'regular'}
                />

                <View style={{ flex: 1 }}>
                  <Text style={[styles.levelNumber, locked && { color: Theme.textMuted }, completed && { color: Theme.primary }]}>
                    Level {level.level_number}
                  </Text>
                  <Text style={[styles.levelTitle, locked && { color: Theme.textSecondary }]} numberOfLines={2}>
                    {level.title.replace(/^Level\s*\d+:\s*/i, '')}
                  </Text>
                  {active ? (
                    <View style={styles.activeRow}>
                      <ProgressFill value={pct} color={Feature.learn.solid} track={Palette.indigo50} style={{ flex: 1 }} delay={250 + i * 50} />
                      <Text style={styles.activePct}>{done}/{total}</Text>
                    </View>
                  ) : (
                    <Text style={styles.levelMeta}>
                      {locked ? 'Finish the previous level to unlock' : `Completed · ${total} signs`}
                    </Text>
                  )}
                </View>

                {locked ? (
                  <View style={styles.lockedPill}>
                    <Text style={styles.lockedText}>Locked</Text>
                  </View>
                ) : (
                  <Icon as={CaretRight} size="sm" color={Theme.textMuted} />
                )}
              </PressableScale>
            </Enter>
          );
        })}

        {levels.length === 0 && <Text style={styles.centerText}>No levels yet. Pull down to refresh.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Theme.background, gap: 10 },
  centerText: { color: Theme.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  errorTitle: { color: Theme.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 6 },
  retryBtn: {
    marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48,
    backgroundColor: Theme.primary, paddingHorizontal: 22, borderRadius: 999,
  },
  retryText: { color: Theme.textWhite, fontWeight: '600', fontSize: 15 },

  eyebrow: { fontSize: 13, fontWeight: '600', color: Feature.learn.solid, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { color: Theme.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
  subtitle: { color: Theme.textSecondary, fontSize: 15, marginTop: 2 },

  summaryCard: { marginTop: 20, borderRadius: 22, padding: 20, overflow: 'hidden', ...Theme.raisedShadow },
  summaryWatermark: { position: 'absolute', right: -20, bottom: -26, transform: [{ rotate: '-12deg' }] },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  summaryValue: { color: '#FFFFFF', fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  summaryTotal: { color: 'rgba(255,255,255,0.75)', fontSize: 20, fontWeight: '500', letterSpacing: 0 },
  summaryPct: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  summaryLabel: { color: 'rgba(255,255,255,0.88)', fontSize: 14, fontWeight: '500', marginTop: 2 },

  section: { marginTop: 28 },
  sectionTitle: { color: Theme.textPrimary, fontSize: 20, fontWeight: '700', letterSpacing: -0.4, marginBottom: 12 },

  group: { backgroundColor: Theme.surface, borderRadius: 20, overflow: 'hidden', ...Theme.cardShadow },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: Theme.border, marginLeft: 62 },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 16, minHeight: 64, backgroundColor: Theme.surface },
  recWord: { color: Theme.textPrimary, fontSize: 16, fontWeight: '600' },
  recReason: { fontSize: 13, marginTop: 2, fontWeight: '500' },

  levelCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden',
    backgroundColor: Theme.surface, borderRadius: 20, paddingVertical: 16, paddingHorizontal: 16, marginBottom: 10, minHeight: 72,
    ...Theme.cardShadow,
  },
  levelCardActive: { ...Theme.raisedShadow },
  levelCardLocked: { backgroundColor: Theme.surfaceAlt, shadowOpacity: 0, elevation: 0 },
  activeAccent: { position: 'absolute', left: 0, top: 16, bottom: 16, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: Feature.learn.solid },
  levelNumber: { color: Feature.learn.solid, fontSize: 12, fontWeight: '700', marginBottom: 1, textTransform: 'uppercase', letterSpacing: 0.5 },
  levelTitle: { color: Theme.textPrimary, fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  levelMeta: { color: Theme.textSecondary, fontSize: 13, marginTop: 3 },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  activePct: { color: Theme.textSecondary, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  lockedPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: Theme.surface },
  lockedText: { color: Theme.textSecondary, fontSize: 12, fontWeight: '600' },
});
