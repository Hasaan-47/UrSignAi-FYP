import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowClockwise, ArrowRight, Confetti, GraduationCap, PlayCircle, WarningCircle } from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feature, Theme } from '@/constants/theme';
import { Enter, ProgressFill } from '@/components/ui/Motion';
import { Glyph } from '@/components/ui/Glyph';
import { Icon, IconTile } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import MasteryPill from '../../components/MasteryPill';
import { getLevels, formatWord, isSignDone, Level, LevelSign } from '../../services/learningApi';

export default function LevelDetailScreen() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [level, setLevel] = useState<Level | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const all = await getLevels();
      const found = all.find((l) => l.id === levelId) ?? null;
      if (!found) throw new Error('This level could not be found.');
      setLevel(found);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load this level.');
    } finally {
      setLoading(false);
    }
  }, [levelId]);

  // Challenge se wapas aane par status naya dikhe
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openChallenge = (sign: LevelSign) => {
    if (!level) return;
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

  const total = level?.signs.length ?? 0;
  const done = level?.signs.filter(isSignDone).length ?? 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const nextSign = level?.signs.find((s) => !isSignDone(s));

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <PressableScale scaleTo={0.94} style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Glyph name="back" size={20} color={Theme.textPrimary} weight={2} />
        </PressableScale>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.primary} />
        </View>
      ) : error || !level ? (
        <View style={[styles.center, { paddingHorizontal: 24 }]}>
          <IconTile as={WarningCircle} tone="red" size={56} iconSize="lg" />
          <Text style={styles.errorTitle}>Level unavailable</Text>
          <Text style={styles.errorText}>{error ?? 'Something went wrong.'}</Text>
          <PressableScale scaleTo={0.96} style={styles.retryBtn} onPress={load} accessibilityRole="button" accessibilityLabel="Try again">
            <Icon as={ArrowClockwise} size="sm" color={Theme.textWhite} weight="bold" />
            <Text style={styles.retryText}>Try again</Text>
          </PressableScale>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Gradient header */}
          <Enter index={0}>
            <LinearGradient colors={[Feature.learn.from, Feature.learn.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerCard}>
              <View style={styles.headerWatermark} pointerEvents="none">
                <GraduationCap size={130} color="rgba(255,255,255,0.10)" weight="fill" />
              </View>
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>Level {level.level_number}</Text>
              </View>
              <Text style={styles.title}>{level.title.replace(/^Level\s*\d+:\s*/i, '')}</Text>
              {!!level.description && <Text style={styles.desc}>{level.description}</Text>}

              <View style={styles.progressRow}>
                <Text style={styles.progressValue}>
                  {done}
                  <Text style={styles.progressTotal}> / {total} mastered</Text>
                </Text>
                <Text style={styles.progressPct}>{pct}%</Text>
              </View>
              <ProgressFill value={pct / 100} color="#FFFFFF" track="rgba(255,255,255,0.25)" height={8} />

              {nextSign ? (
                <PressableScale scaleTo={0.97} style={styles.startBtn} onPress={() => openChallenge(nextSign)} accessibilityRole="button">
                  <Text style={styles.startBtnText}>
                    {done === 0 ? 'Start level' : `Continue with ${formatWord(nextSign.word)}`}
                  </Text>
                  <Icon as={ArrowRight} size="sm" color={Feature.learn.to} weight="bold" />
                </PressableScale>
              ) : (
                <View style={styles.doneBox}>
                  <Icon as={Confetti} size="md" color="#FFFFFF" weight="fill" />
                  <Text style={styles.doneText}>Level complete. Great work!</Text>
                </View>
              )}
            </LinearGradient>
          </Enter>

          {/* Signs */}
          <Enter index={1}>
            <Text style={styles.sectionTitle}>Signs in this level</Text>
          </Enter>
          <View style={styles.group}>
            {level.signs.map((sign, i) => (
              <Enter key={sign.id} index={2 + i}>
                {i > 0 && <View style={styles.separator} />}
                <PressableScale
                  scaleTo={0.98}
                  style={styles.signRow}
                  onPress={() => openChallenge(sign)}
                  accessibilityRole="button"
                  accessibilityLabel={`Practise ${formatWord(sign.word)}`}
                >
                  <Icon as={PlayCircle} size={32} color={Feature.learn.solid} weight="duotone" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.signWord}>{formatWord(sign.word)}</Text>
                    <Text style={styles.signHint}>Watch, then sign it on camera</Text>
                  </View>
                  <MasteryPill status={sign.mastery_status} />
                </PressableScale>
              </Enter>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  errorTitle: { color: Theme.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 6 },
  errorText: { color: Theme.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retryBtn: {
    marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48,
    backgroundColor: Feature.learn.solid, paddingHorizontal: 22, borderRadius: 999,
  },
  retryText: { color: Theme.textWhite, fontWeight: '600', fontSize: 15 },

  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.surface,
    alignItems: 'center', justifyContent: 'center', ...Theme.cardShadow,
  },

  headerCard: { borderRadius: 22, padding: 20, overflow: 'hidden', ...Theme.raisedShadow },
  headerWatermark: { position: 'absolute', right: -22, top: -10, transform: [{ rotate: '-12deg' }] },
  levelBadge: {
    alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10,
  },
  levelBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  title: { color: '#FFFFFF', fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  desc: { color: 'rgba(255,255,255,0.88)', fontSize: 15, lineHeight: 21, marginTop: 4 },

  progressRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  progressValue: { color: '#FFFFFF', fontSize: 26, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  progressTotal: { color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: '500', letterSpacing: 0 },
  progressPct: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  startBtn: {
    marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    minHeight: 52, borderRadius: 999, backgroundColor: '#FFFFFF',
  },
  startBtnText: { color: Feature.learn.to, fontSize: 16, fontWeight: '700' },
  doneBox: {
    marginTop: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    minHeight: 52, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)',
  },
  doneText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },

  sectionTitle: { color: Theme.textPrimary, fontSize: 20, fontWeight: '700', letterSpacing: -0.4, marginTop: 28, marginBottom: 12 },
  group: { backgroundColor: Theme.surface, borderRadius: 20, overflow: 'hidden', ...Theme.cardShadow },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: Theme.border, marginLeft: 62 },
  signRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 16,
    minHeight: 64, backgroundColor: Theme.surface,
  },
  signWord: { color: Theme.textPrimary, fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  signHint: { color: Theme.textSecondary, fontSize: 13, marginTop: 2 },
});
