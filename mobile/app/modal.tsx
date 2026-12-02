import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppColors, FontSize, Spacing } from '@/constants/app-theme';
import { Glyph } from '@/components/ui/Glyph';
import { BookmarksSimple } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Enter } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { Feature } from '@/constants/theme';

const F = Feature.dictionary;

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <Enter index={0} style={{ alignItems: 'center', width: '100%' }}>
        <Icon as={BookmarksSimple} size={48} color={F.solid} weight="duotone" style={{ marginBottom: 16 }} />
        <Text style={styles.eyebrow}>Your practice</Text>
        <Text style={styles.title}>Make learning yours</Text>
        <Text style={styles.copy}>Save signs you want to revisit and build a practice rhythm that works for you.</Text>
      </Enter>
      <Enter index={1} style={{ width: '100%' }}>
        <Link href="/(tabs)/dictionary" dismissTo asChild>
          <PressableScale scaleTo={0.96} accessibilityRole="button">
            <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
              <Text style={styles.buttonText}>Explore the dictionary</Text>
              <Glyph name="arrow-right" size={14} color="#FFFFFF" weight={2} />
            </LinearGradient>
          </PressableScale>
        </Link>
      </Enter>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.surface, padding: Spacing.xl, paddingTop: Spacing.sm, alignItems: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: AppColors.border, marginBottom: 32 },
  eyebrow: { color: F.solid, fontSize: 13, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { color: AppColors.textPrimary, fontSize: 28, lineHeight: 33, fontWeight: '700', letterSpacing: -0.6, textAlign: 'center' },
  copy: { color: AppColors.textSecondary, fontSize: FontSize.base, lineHeight: 23, textAlign: 'center', marginTop: 10, marginBottom: 26 },
  button: {
    width: '100%', height: 54, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  buttonText: { color: '#FFFFFF', fontSize: FontSize.base, fontWeight: '700' },
});
