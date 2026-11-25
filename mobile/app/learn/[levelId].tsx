import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColors, FontSize, Radius, Spacing } from '../../constants/app-theme';
import MasteryPill from '../../components/MasteryPill';
import { getLevels, formatWord, isSignDone, Level, LevelSign } from '../../services/learningApi';

const MINT_BORDER = '#BFE8D4';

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
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={AppColors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {level ? `Level ${level.level_number}` : 'Level'}
          </Text>
          {level && (
            <Text style={styles.topSub} numberOfLines={1}>
              {level.title}
            </Text>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={AppColors.primary} />
        </View>
      ) : error || !level ? (
        <View style={[styles.center, { paddingHorizontal: Spacing.lg }]}>
          <Ionicons name="alert-circle-outline" size={44} color={AppColors.textMuted} />
          <Text style={styles.errorText}>{error ?? 'Something went wrong.'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load} activeOpacity={0.85}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: Spacing.md,
            paddingBottom: insets.bottom + 40,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Progress card */}
          <View style={styles.progressCard}>
            {!!level.description && <Text style={styles.desc}>{level.description}</Text>}
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Progress</Text>
              <Text style={styles.progressValue}>
                {done}/{total} mastered
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${pct}%` }]} />
            </View>

            {nextSign ? (
              <TouchableOpacity
                style={styles.startBtn}
                onPress={() => openChallenge(nextSign)}
                activeOpacity={0.88}
              >
                <Ionicons name="videocam" size={18} color="#FFFFFF" />
                <Text style={styles.startBtnText}>
                  {done === 0 ? 'Start level' : `Continue with ${formatWord(nextSign.word)}`}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.doneBox}>
                <Ionicons name="trophy" size={18} color={AppColors.primary} />
                <Text style={styles.doneText}>Level complete. Great work!</Text>
              </View>
            )}
          </View>

          {/* Signs */}
          <Text style={styles.sectionTitle}>Signs in this level</Text>
          {level.signs.map((sign) => (
            <TouchableOpacity
              key={sign.id}
              style={styles.signRow}
              activeOpacity={0.85}
              onPress={() => openChallenge(sign)}
            >
              <View style={styles.playBubble}>
                <Ionicons name="play" size={16} color={AppColors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.signWord}>{formatWord(sign.word)}</Text>
                <Text style={styles.signHint}>Watch, then sign it on camera</Text>
              </View>
              <MasteryPill status={sign.mastery_status} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  errorText: { color: AppColors.textSecondary, fontSize: FontSize.sm, textAlign: 'center' },
  retryBtn: {
    marginTop: 6,
    backgroundColor: AppColors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  retryText: { color: '#FFFFFF', fontWeight: '800', fontSize: FontSize.sm },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: AppColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: AppColors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  topSub: { color: AppColors.textSecondary, fontSize: FontSize.sm },

  progressCard: {
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    borderRadius: Radius.md,
    padding: 16,
    marginTop: Spacing.sm,
  },
  desc: { color: AppColors.textSecondary, fontSize: FontSize.sm, lineHeight: 20, marginBottom: 12 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { color: AppColors.textSecondary, fontSize: 12, fontWeight: '700' },
  progressValue: { color: AppColors.primary, fontSize: 12, fontWeight: '800' },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 4, backgroundColor: AppColors.primary },
  startBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: Radius.md,
    backgroundColor: AppColors.primary,
  },
  startBtnText: { color: '#FFFFFF', fontSize: FontSize.sm, fontWeight: '800' },
  doneBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: Radius.md,
    backgroundColor: AppColors.primaryLight,
  },
  doneText: { color: AppColors.primary, fontSize: FontSize.sm, fontWeight: '800' },

  sectionTitle: {
    color: AppColors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '800',
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  signRow: {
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
  playBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: AppColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signWord: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '800' },
  signHint: { color: AppColors.textMuted, fontSize: 12, marginTop: 2 },
});