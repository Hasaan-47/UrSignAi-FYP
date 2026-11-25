import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppColors, FontSize, Radius, Spacing } from '@/constants/app-theme';

const lessons = [
  { icon: 'hand-left-outline' as const, title: 'Start with the basics', copy: 'Learn five everyday signs', color: AppColors.secondary },
  { icon: 'chatbubbles-outline' as const, title: 'Useful conversations', copy: 'Build confidence, one phrase at a time', color: AppColors.accent },
  { icon: 'people-outline' as const, title: 'Practice together', copy: 'Make communication more accessible', color: AppColors.cyan },
];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 104 }}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>LEARN AT YOUR PACE</Text>
            <Text style={styles.title}>Explore</Text>
          </View>
          <View style={styles.sparkle}>
            <Ionicons name="sparkles" size={22} color={AppColors.accent} />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}><Ionicons name="compass-outline" size={30} color={AppColors.secondary} /></View>
          <Text style={styles.heroTitle}>Small steps, real connection.</Text>
          <Text style={styles.heroCopy}>Explore practical Pakistani Sign Language lessons and make every interaction more meaningful.</Text>
          <TouchableOpacity style={styles.heroButton} onPress={() => router.push('/dictionary')} activeOpacity={0.85}>
            <Text style={styles.heroButtonText}>Browse the dictionary</Text>
            <Ionicons name="arrow-forward" size={17} color={AppColors.background} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Suggested for you</Text>
        {lessons.map((lesson) => (
          <TouchableOpacity key={lesson.title} style={styles.lessonCard} activeOpacity={0.82} onPress={() => router.push('/dictionary')}>
            <View style={[styles.lessonIcon, { backgroundColor: `${lesson.color}20` }]}>
              <Ionicons name={lesson.icon} size={24} color={lesson.color} />
            </View>
            <View style={styles.lessonCopy}>
              <Text style={styles.lessonTitle}>{lesson.title}</Text>
              <Text style={styles.lessonSubtitle}>{lesson.copy}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={AppColors.textMuted} />
          </TouchableOpacity>
        ))}

        <View style={styles.tipCard}>
          <Ionicons name="bulb-outline" size={22} color={AppColors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>A little tip</Text>
            <Text style={styles.tipCopy}>Good lighting and a clear background make camera practice more accurate.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg },
  eyebrow: { color: AppColors.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.3, marginBottom: 6 },
  title: { color: AppColors.textPrimary, fontSize: 34, fontWeight: '900' },
  sparkle: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: AppColors.accentLight },
  hero: { marginHorizontal: Spacing.lg, padding: 22, borderRadius: Radius.xl, backgroundColor: AppColors.surfaceElevated, borderWidth: 1, borderColor: AppColors.border },
  heroIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(43,196,138,0.14)', marginBottom: 18 },
  heroTitle: { color: AppColors.textPrimary, fontSize: FontSize.xl, fontWeight: '900', marginBottom: 8 },
  heroCopy: { color: AppColors.textSecondary, fontSize: FontSize.base, lineHeight: 23, marginBottom: 20 },
  heroButton: { height: 50, borderRadius: Radius.md, backgroundColor: AppColors.secondary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  heroButtonText: { color: AppColors.background, fontWeight: '900', fontSize: FontSize.sm },
  sectionTitle: { color: AppColors.textPrimary, fontSize: FontSize.lg, fontWeight: '900', marginHorizontal: Spacing.lg, marginTop: 30, marginBottom: 12 },
  lessonCard: { marginHorizontal: Spacing.lg, marginBottom: 10, padding: 15, borderRadius: Radius.lg, backgroundColor: AppColors.surface, borderWidth: 1, borderColor: AppColors.border, flexDirection: 'row', alignItems: 'center' },
  lessonIcon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  lessonCopy: { flex: 1 },
  lessonTitle: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '800', marginBottom: 4 },
  lessonSubtitle: { color: AppColors.textSecondary, fontSize: FontSize.sm },
  tipCard: { margin: Spacing.lg, marginTop: 22, padding: 17, borderRadius: Radius.lg, backgroundColor: AppColors.accentLight, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tipTitle: { color: AppColors.textPrimary, fontSize: FontSize.sm, fontWeight: '900', marginBottom: 4 },
  tipCopy: { color: AppColors.textSecondary, fontSize: FontSize.sm, lineHeight: 19 },
});
