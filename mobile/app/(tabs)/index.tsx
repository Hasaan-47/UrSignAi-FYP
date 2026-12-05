import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight, ArrowUpRight, BookOpenText, Flame, HandWaving, List, Play, SealCheck, Sparkle, Stack, TextAa, VideoCamera,
} from 'phosphor-react-native';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import Sidebar from '@/components/Sidebar';
import { Icon } from '@/components/ui/Icon';
import { Enter } from '@/components/ui/Motion';
import { PressableScale } from '@/components/ui/PressableScale';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feature, Palette, Theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { getLevels, getProgressSummary, isSignDone } from '@/services/learningApi';
import { getAllSigns, Sign } from '@/services/signsApi';

/**
 * Har din ek sign chunta hai. Signs ko id se sort karte hain taake API ke
 * order se farq na pade, aur local date se din ginte hain taake raat 12 baje badle.
 */
function pickSignOfTheDay(signs: Sign[]): Sign | null {
  if (!signs.length) return null;
  const sorted = [...signs].sort((a, b) => a.id.localeCompare(b.id));
  const now = new Date();
  const dayNumber = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  return sorted[dayNumber % sorted.length];
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [userName, setUserName] = useState<string>('Learner');
  const [userInitial, setUserInitial] = useState<string>('L');
  const [streak, setStreak] = useState<number | null>(null);
  const [masteredCount, setMasteredCount] = useState<number | null>(null);
  const [currentLevelNumber, setCurrentLevelNumber] = useState<number | null>(null);
  const [dailySign, setDailySign] = useState<Sign | null>(null);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const loadDashboardData = useCallback(async () => {
    setLoadFailed(false);

    // Name: local session se, network ki zaroorat nahi
    try {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (user) {
        const displayName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split('@')[0] ||
          'Learner';
        setUserName(displayName);
        setUserInitial(displayName.charAt(0).toUpperCase());
      }
    } catch {
      // name default hi rahega
    }

    // Levels, streak aur dictionary signs alag alag (ek fail ho to baaki chalein)
    const [levelsRes, progressRes, signsRes] = await Promise.allSettled([
      getLevels(),
      getProgressSummary(),
      getAllSigns(),
    ]);

    if (levelsRes.status === 'fulfilled') {
      const levels = levelsRes.value;
      setMasteredCount(
        levels.reduce((total, lvl) => total + lvl.signs.filter(isSignDone).length, 0),
      );
      const active = levels.find((lvl) => lvl.status === 'in_progress');
      setCurrentLevelNumber(
        active ? active.level_number : levels.length ? levels[levels.length - 1].level_number : null,
      );
    }

    if (progressRes.status === 'fulfilled') {
      setStreak(progressRes.value.current_streak ?? 0);
    }

    if (signsRes.status === 'fulfilled') {
      setDailySign(pickSignOfTheDay(signsRes.value));
    }

    if (
      levelsRes.status === 'rejected' ||
      progressRes.status === 'rejected' ||
      signsRes.status === 'rejected'
    ) {
      setLoadFailed(true);
    }
  }, []);

  // Screen focus hote hi data refresh
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };


  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Theme.primary} colors={[Theme.primary]} />
        }
      >
        {/* Header */}
        <Enter index={0} style={styles.headerRow}>
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={10}
            style={styles.menuBtn}
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
          >
            <Icon as={List} size={22} color={Theme.textPrimary} weight="bold" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>{dateLabel}</Text>
            <Text style={styles.greeting} numberOfLines={1}>{greeting},</Text>
            <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{userName}</Text>
          </View>
          <Pressable
            onPress={() => setMenuOpen(true)}
            hitSlop={8}
            style={styles.avatarCircle}
            accessibilityRole="button"
            accessibilityLabel="Open account menu"
          >
            <Text style={styles.avatarText}>{userInitial}</Text>
          </Pressable>
        </Enter>

        {/* Primary feature */}
        <Enter index={1}>
          <PressableScale scaleTo={0.98} onPress={() => router.push('/(tabs)/translate')} accessibilityRole="button" accessibilityLabel="Start a Sign to Voice conversation">
            <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
              <View style={styles.heroWatermark} pointerEvents="none">
                <HandWaving size={170} color="rgba(255,255,255,0.10)" weight="fill" />
              </View>
              <View style={styles.heroTopRow}>
                <Icon as={HandWaving} size={30} color="#FFFFFF" weight="duotone" />
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.livePillText}>Live</Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>Sign to Voice</Text>
              <Text style={styles.heroDescription}>
                Sign to the camera and hear it spoken in Urdu and English, in real time.
              </Text>
              <View style={styles.heroButton}>
                <Text style={styles.heroButtonText}>Start conversation</Text>
                <Icon as={ArrowRight} size="sm" color={Feature.voice.to} weight="bold" />
              </View>
            </LinearGradient>
          </PressableScale>
        </Enter>

        {/* Progress */}
        <Enter index={2}>
          <View style={styles.statsCard}>
            <Stat icon={Flame} color={Palette.orange500} value={streak} label="Day streak" />
            <View style={styles.statDivider} />
            <Stat icon={SealCheck} color={Theme.primary} value={masteredCount} label="Mastered"
              onPress={() => router.push('/(tabs)/learn')} />
            <View style={styles.statDivider} />
            <Stat icon={Stack} color={Feature.learn.solid} value={currentLevelNumber} label="Level"
              onPress={() => router.push('/(tabs)/learn')} />
          </View>
          {loadFailed && <Text style={styles.offlineNote}>You're offline. Pull down to refresh.</Text>}
        </Enter>

        {/* Explore grid */}
        <Enter index={3}>
          <Text style={styles.sectionTitle}>Explore</Text>
        </Enter>
        <View style={styles.grid}>
          <Enter index={4} style={styles.gridCell}>
            <FeatureCard icon={TextAa} colors={Feature.textToSign} title="Text to Sign" subtitle="Type it, see it signed"
              onPress={() => router.push('/text-to-sign')} />
          </Enter>
          <Enter index={5} style={styles.gridCell}>
            <FeatureCard icon={Sparkle} colors={Feature.assistant} title="AI Assistant" subtitle="Ask anything about PSL"
              onPress={() => router.push('/chat' as any)} />
          </Enter>
          <Enter index={6} style={styles.gridCell}>
            <FeatureCard icon={BookOpenText} colors={Feature.dictionary} title="Dictionary" subtitle="255+ signs, EN & اردو"
              onPress={() => router.push('/(tabs)/dictionary')} />
          </Enter>
          <Enter index={7} style={styles.gridCell}>
            <FeatureCard icon={VideoCamera} colors={Feature.practice} title="Practice" subtitle="Get instant AI feedback"
              onPress={() => router.push('/(tabs)/practice')} />
          </Enter>
        </View>

        {/* Sign of the Day */}
        <Enter index={8}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Sign of the day</Text>
            <Text style={styles.sectionLink} onPress={() => router.push('/(tabs)/dictionary')}>See all</Text>
          </View>
          {dailySign ? (
            <PressableScale scaleTo={0.98} style={styles.dailySignCard} onPress={() => router.push(`/dictionary/${dailySign.id}`)}
              accessibilityRole="button" accessibilityLabel={`Sign of the day: ${dailySign.display_name}. Watch how it is signed`}>
              <View style={styles.dailyAccent} />
              <View style={styles.dailySignContent}>
                <Text style={styles.dailyCategory}>{dailySign.category || 'Vocabulary'}</Text>
                <Text style={styles.englishWord} numberOfLines={2}>{dailySign.display_name}</Text>
                {dailySign.urdu_word ? (
                  <Text style={styles.urduWord}>{dailySign.urdu_word}</Text>
                ) : (
                  <Text style={styles.dailyHint}>Tap to watch how it is signed</Text>
                )}
              </View>
              <LinearGradient colors={[Feature.dictionary.from, Feature.dictionary.to]} style={styles.playButton}>
                <Play size={20} color="#FFFFFF" weight="fill" />
              </LinearGradient>
            </PressableScale>
          ) : (
            <View style={styles.dailySignCard}>
              <Text style={styles.dailyHint}>
                {loadFailed ? "Couldn't load today's sign. Pull to refresh." : "Loading today's sign…"}
              </Text>
            </View>
          )}
        </Enter>
      </ScrollView>

      <Sidebar visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}

function Stat({ icon, color, value, label, onPress }: {
  icon: PhosphorIcon; color: string; value: number | null; label: string; onPress?: () => void;
}) {
  return (
    <PressableScale scaleTo={0.96} style={styles.stat} onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={`${label}: ${value ?? 'unknown'}`}>
      <View style={styles.statTop}>
        <Icon as={icon} size={22} color={color} weight="fill" />
        <Text style={styles.statValue}>{value ?? '–'}</Text>
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </PressableScale>
  );
}

function FeatureCard({ icon: IconCmp, colors, title, subtitle, onPress }: {
  icon: PhosphorIcon; colors: { from: string; to: string }; title: string; subtitle: string; onPress: () => void;
}) {
  return (
    <PressableScale scaleTo={0.96} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`}>
      <LinearGradient colors={[colors.from, colors.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.featureCard}>
        <View style={styles.featureWatermark} pointerEvents="none">
          <IconCmp size={96} color="rgba(255,255,255,0.12)" weight="fill" />
        </View>
        <View style={styles.featureTop}>
          <IconCmp size={28} color="#FFFFFF" weight="duotone" />
          <ArrowUpRight size={18} color="rgba(255,255,255,0.85)" weight="bold" />
        </View>
        <View>
          <Text style={styles.featureTitle}>{title}</Text>
          <Text style={styles.featureSubtitle} numberOfLines={2}>{subtitle}</Text>
        </View>
      </LinearGradient>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12 },

  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 12 },
  menuBtn: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: Theme.surface,
    borderWidth: 1, borderColor: Theme.border, alignItems: 'center', justifyContent: 'center',
    alignSelf: 'flex-start', marginTop: 2, ...Theme.cardShadow,
  },
  eyebrow: { fontSize: 13, fontWeight: '600', color: Theme.textMuted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6 },
  greeting: { fontSize: 17, fontWeight: '500', color: Theme.textSecondary },
  name: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: Theme.textPrimary, letterSpacing: -0.8 },
  avatarCircle: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: Theme.textPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },

  heroCard: { borderRadius: 26, padding: 22, marginBottom: 16, overflow: 'hidden', ...Theme.raisedShadow },
  heroWatermark: { position: 'absolute', right: -30, bottom: -34, transform: [{ rotate: '-14deg' }] },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  livePill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#6EE7B7' },
  livePillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.3 },
  heroTitle: { fontSize: 28, lineHeight: 32, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.6, marginBottom: 6 },
  heroDescription: { fontSize: 15, color: 'rgba(255,255,255,0.9)', lineHeight: 21, marginBottom: 20, maxWidth: 290 },
  heroButton: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 46,
    backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 20,
  },
  heroButtonText: { fontSize: 15, fontWeight: '700', color: Feature.voice.to },

  statsCard: {
    flexDirection: 'row', backgroundColor: Theme.surface, borderRadius: 22, paddingVertical: 16, marginBottom: 6,
    ...Theme.cardShadow,
  },
  stat: { flex: 1, paddingHorizontal: 16 },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: Theme.border, marginVertical: 4 },
  statValue: { fontSize: 26, lineHeight: 30, fontWeight: '700', color: Theme.textPrimary, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 13, fontWeight: '500', color: Theme.textSecondary, marginTop: 4 },
  offlineNote: { fontSize: 12, color: Theme.textMuted, marginTop: 6 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: Theme.textPrimary, letterSpacing: -0.4, marginTop: 22, marginBottom: 12 },
  sectionLink: { fontSize: 14, fontWeight: '600', color: Theme.primary, padding: 6 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  gridCell: { width: '50%', padding: 6 },
  featureCard: { minHeight: 150, borderRadius: 22, padding: 16, justifyContent: 'space-between', overflow: 'hidden' },
  featureWatermark: { position: 'absolute', right: -18, bottom: -18, transform: [{ rotate: '-12deg' }] },
  featureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  featureTitle: { fontSize: 17, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
  featureSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.88)', marginTop: 2, lineHeight: 17 },

  dailySignCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.surface, borderRadius: 22, padding: 18,
    overflow: 'hidden', ...Theme.cardShadow,
  },
  dailyAccent: { position: 'absolute', left: 0, top: 18, bottom: 18, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: Feature.dictionary.from },
  dailySignContent: { flex: 1, paddingLeft: 6 },
  dailyCategory: { fontSize: 12, fontWeight: '700', color: Feature.dictionary.solid, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 4 },
  englishWord: { fontSize: 24, fontWeight: '700', color: Theme.textPrimary, letterSpacing: -0.5 },
  urduWord: { fontSize: 17, color: Theme.textSecondary, marginTop: 2 },
  dailyHint: { fontSize: 13, color: Theme.textMuted, marginTop: 2 },
  playButton: {
    width: 50, height: 50, borderRadius: 25,
    alignItems: 'center', justifyContent: 'center', marginLeft: 12, paddingLeft: 2,
  },
});
