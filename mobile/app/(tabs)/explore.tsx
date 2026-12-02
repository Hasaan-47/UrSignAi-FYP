import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppColors, FontSize, Spacing } from '@/constants/app-theme';
import { Glyph } from '@/components/ui/Glyph';
import { ChatsCircle, Compass, Lightbulb, Plant, UsersThree } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Enter } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { PressableScale } from '@/components/ui/PressableScale';
import { Feature, Palette, Theme } from '@/constants/theme';

const F = Feature.learn;

const lessons = [
  { title: 'Start with the basics', copy: 'Learn five everyday signs', icon: Plant, color: Palette.emerald700 },
  { title: 'Useful conversations', copy: 'Build confidence, one phrase at a time', icon: ChatsCircle, color: Palette.blue600 },
  { title: 'Practice together', copy: 'Make communication more accessible', icon: UsersThree, color: Palette.rose600 },
];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 104 }}>
        <Enter index={0} style={styles.header}>
          <Text style={styles.eyebrow}>Learn at your pace</Text>
          <Text style={styles.title}>Explore</Text>
        </Enter>

        <Enter index={1}>
          <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <Icon as={Compass} size={36} color="#FFFFFF" weight="duotone" style={{ marginBottom: 14 }} />
            <Text style={styles.heroTitle}>Small steps, real connection.</Text>
            <Text style={styles.heroCopy}>Explore practical Pakistani Sign Language lessons and make every interaction more meaningful.</Text>
            <PressableScale scaleTo={0.96} style={styles.heroButton} onPress={() => router.push('/dictionary')} accessibilityRole="button">
              <Text style={styles.heroButtonText}>Browse the dictionary</Text>
              <Glyph name="arrow-right" size={16} color={F.to} weight={2} />
            </PressableScale>
          </LinearGradient>
        </Enter>

        <Enter index={2}>
          <Text style={styles.sectionTitle}>Suggested for you</Text>
        </Enter>
        <View style={styles.listGroup}>
          {lessons.map((lesson, i) => (
            <Enter key={lesson.title} index={i + 3}>
              <PressableScale
                scaleTo={0.985}
                style={[styles.lessonRow, i > 0 && styles.lessonRowBorder]}
                onPress={() => router.push('/dictionary')}
                accessibilityRole="button"
                accessibilityLabel={lesson.title}>
                <Icon as={lesson.icon} size={28} color={lesson.color} weight="duotone" />
                <View style={styles.lessonCopy}>
                  <Text style={styles.lessonTitle}>{lesson.title}</Text>
                  <Text style={styles.lessonSubtitle}>{lesson.copy}</Text>
                </View>
                <Glyph name="chevron" size={16} color={AppColors.textMuted} />
              </PressableScale>
            </Enter>
          ))}
        </View>

        <Enter index={6} style={styles.tipCard}>
          <Icon as={Lightbulb} size="lg" color={Theme.accentAmber} weight="duotone" />
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>A little tip</Text>
            <Text style={styles.tipCopy}>Good lighting and a clear background make camera practice more accurate.</Text>
          </View>
        </Enter>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  header: { paddingHorizontal: 20, marginBottom: Spacing.lg },
  eyebrow: { color: F.solid, fontSize: 13, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { color: AppColors.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
  hero: {
    marginHorizontal: 20, padding: 22, borderRadius: 22, ...Theme.raisedShadow,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.5, marginBottom: 8 },
  heroCopy: { color: 'rgba(255,255,255,0.9)', fontSize: FontSize.base, lineHeight: 23, marginBottom: 20 },
  heroButton: {
    height: 50, borderRadius: 999, backgroundColor: '#FFFFFF',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  heroButtonText: { color: F.to, fontWeight: '700', fontSize: FontSize.base },
  sectionTitle: {
    color: AppColors.textSecondary, fontSize: 13, fontWeight: '600',
    marginHorizontal: 20, marginTop: 30, marginBottom: 10,
  },
  listGroup: {
    marginHorizontal: 20, borderRadius: 22, backgroundColor: AppColors.surface, overflow: 'hidden',
    ...Theme.cardShadow,
  },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, paddingHorizontal: 18, minHeight: 64, backgroundColor: AppColors.surface },
  lessonRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: AppColors.border },
  lessonCopy: { flex: 1, paddingRight: 10 },
  lessonTitle: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '600', marginBottom: 2 },
  lessonSubtitle: { color: AppColors.textSecondary, fontSize: FontSize.sm },
  tipCard: {
    margin: 20, marginTop: 22, padding: 16, borderRadius: 22, backgroundColor: Theme.accentAmberLight,
    flexDirection: 'row', gap: 12,
  },
  tipTitle: { color: AppColors.textPrimary, fontSize: FontSize.sm, fontWeight: '600', marginBottom: 4 },
  tipCopy: { color: AppColors.textSecondary, fontSize: FontSize.sm, lineHeight: 19 },
});
