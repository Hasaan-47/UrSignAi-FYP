import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppColors, FontSize, Radius, Spacing } from '@/constants/app-theme';

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.handle} />
      <View style={styles.icon}><Ionicons name="hand-left-outline" size={28} color={AppColors.secondary} /></View>
      <Text style={styles.title}>Make learning yours</Text>
      <Text style={styles.copy}>Save signs you want to revisit and build a practice rhythm that works for you.</Text>
      <Link href="/(tabs)/dictionary" dismissTo asChild>
        <TouchableOpacity style={styles.button} activeOpacity={0.85}>
          <Text style={styles.buttonText}>Explore the dictionary</Text>
          <Ionicons name="arrow-forward" size={18} color={AppColors.background} />
        </TouchableOpacity>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.surface, padding: Spacing.xl, paddingTop: Spacing.sm, alignItems: 'center' },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: AppColors.border, marginBottom: 42 },
  icon: { width: 68, height: 68, borderRadius: 22, backgroundColor: 'rgba(43,196,138,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { color: AppColors.textPrimary, fontSize: FontSize.xl, fontWeight: '900', textAlign: 'center' },
  copy: { color: AppColors.textSecondary, fontSize: FontSize.base, lineHeight: 23, textAlign: 'center', marginTop: 10, marginBottom: 26 },
  button: { width: '100%', height: 54, borderRadius: Radius.md, backgroundColor: AppColors.secondary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { color: AppColors.background, fontSize: FontSize.sm, fontWeight: '900' },
});
