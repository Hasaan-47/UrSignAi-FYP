import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@/constants/theme';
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

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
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
        {/* Top Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeSubtitle}>WELCOME BACK</Text>
            <Text style={styles.userName}>Hi, {userName} 👋</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.streakBadge}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakCount}>{streak === null ? '–' : `${streak}d`}</Text>
            </View>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{userInitial}</Text>
            </View>
          </View>
        </View>

        {/* Module 5: Sign to Voice Hero Banner */}
        <TouchableOpacity
          style={styles.heroCard}
          activeOpacity={0.9}
          onPress={() => router.push('/(tabs)/translate')}
        >
          <View style={styles.heroGlowCircle} />
          <View style={styles.heroBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>MODULE 5 • LIVE CONVERSATION</Text>
          </View>

          <Text style={styles.heroTitle}>Sign to Voice</Text>
          <Text style={styles.heroDescription}>
            Translate Pakistan Sign Language gestures into spoken Urdu and English speech in real time.
          </Text>

          <View style={styles.heroButton}>
            <Text style={styles.heroButtonText}>Start Conversation</Text>
            <Ionicons name="arrow-forward" size={16} color={Theme.primary} />
          </View>
        </TouchableOpacity>

        {/* Module 6: Text to Sign */}
        <TouchableOpacity
          style={[styles.t2sCard, { marginBottom: 12 }]}
          activeOpacity={0.85}
          onPress={() => router.push('/text-to-sign')}
        >
          <View style={styles.t2sIconBox}>
            <Ionicons name="hand-left" size={22} color={Theme.primary} />
          </View>
          <View style={styles.t2sContent}>
            <Text style={styles.t2sTitle}>Text to Sign</Text>
            <Text style={styles.t2sSubtitle}>Type a phrase and watch its PSL signs</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Theme.textMuted} />
        </TouchableOpacity>

        {/* Module 7: UrSignAI Assistant (Chatbot) */}
        <TouchableOpacity
          style={styles.t2sCard}
          activeOpacity={0.85}
          onPress={() => router.push('/chat' as any)}
        >
          <View style={styles.t2sIconBox}>
            <Ionicons name="chatbubble-ellipses" size={22} color={Theme.primary} />
          </View>
          <View style={styles.t2sContent}>
            <Text style={styles.t2sTitle}>UrSignAI Assistant</Text>
            <Text style={styles.t2sSubtitle}>Ask about PSL signs, levels or your progress</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Theme.textMuted} />
        </TouchableOpacity>

        {/* Stats Grid - Live Data */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: Theme.accentAmberLight }]}>
              <Ionicons name="flame" size={20} color={Theme.accentAmber} />
            </View>
            <Text style={styles.statValue}>{streak ?? '–'}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
            <Text style={styles.statSubText}>
              {streak === 0 ? 'Practice today to start' : 'Keep it going!'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/learn')}
          >
            <View style={[styles.statIconBox, { backgroundColor: Theme.primaryLight }]}>
              <Ionicons name="school" size={20} color={Theme.primary} />
            </View>
            <Text style={styles.statValue}>{masteredCount ?? '–'}</Text>
            <Text style={styles.statLabel}>Signs Mastered</Text>
            <Text style={styles.statSubText}>
              {loadFailed
                ? 'Offline. Pull to refresh'
                : currentLevelNumber
                ? `Level ${currentLevelNumber} active →`
                : 'Open Learn →'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sign of the Day - dictionary ke asli signs se */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Sign of the Day</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/dictionary')}>
              <Text style={styles.seeAllText}>Dictionary →</Text>
            </TouchableOpacity>
          </View>

          {dailySign ? (
            <TouchableOpacity
              style={styles.dailySignCard}
              activeOpacity={0.8}
              onPress={() => router.push(`/dictionary/${dailySign.id}`)}
            >
              <View style={styles.dailySignContent}>
                <View style={styles.signHeader}>
                  <Text style={styles.englishWord} numberOfLines={1}>
                    {dailySign.display_name}
                  </Text>
                  <View style={styles.verifiedTag}>
                    <Ionicons name="pricetag" size={11} color={Theme.primary} />
                    <Text style={styles.verifiedText}>{dailySign.category || 'Vocabulary'}</Text>
                  </View>
                </View>
                <Text style={styles.dailySignHint}>Tap to watch how it is signed</Text>
              </View>
              <View style={styles.playIconCircle}>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.dailySignCard}>
              <View style={styles.dailySignContent}>
                <Text style={styles.dailySignHint}>
                  {loadFailed ? "Couldn't load today's sign. Pull to refresh." : "Loading today's sign..."}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.textMuted,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  userName: {
    fontSize: 26,
    fontWeight: '800',
    color: Theme.textPrimary,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.accentAmberLight,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  streakEmoji: {
    fontSize: 13,
    marginRight: 4,
  },
  streakCount: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.accentAmber,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Theme.border,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.primary,
  },
  heroCard: {
    backgroundColor: Theme.primary,
    borderRadius: 24,
    padding: 22,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
    ...Theme.cardShadow,
  },
  heroGlowCircle: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
    marginRight: 6,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  heroDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 18,
    marginBottom: 18,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
    gap: 6,
  },
  heroButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.primary,
  },
  t2sCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.border,
    marginBottom: 20,
    ...Theme.cardShadow,
  },
  t2sIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  t2sContent: {
    flex: 1,
  },
  t2sTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.textPrimary,
  },
  t2sSubtitle: {
    fontSize: 12,
    color: Theme.textMuted,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: Theme.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.border,
    ...Theme.cardShadow,
  },
  statIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Theme.textPrimary,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.textSecondary,
    marginTop: 2,
  },
  statSubText: {
    fontSize: 11,
    fontWeight: '500',
    color: Theme.textMuted,
    marginTop: 4,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Theme.textPrimary,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.primary,
  },
  dailySignCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.border,
    ...Theme.cardShadow,
  },
  dailySignContent: {
    flex: 1,
  },
  signHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  englishWord: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Theme.textPrimary,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 3,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.primary,
  },
  dailySignHint: {
    fontSize: 12,
    color: Theme.textMuted,
    marginTop: 2,
  },
  playIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
});