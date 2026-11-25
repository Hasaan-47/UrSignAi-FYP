import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { getSignById, Sign } from '@/services/signsApi';
import { AppColors, Spacing, Radius, FontSize, Shadow } from '@/constants/app-theme';

export default function SignDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [sign, setSign] = useState<Sign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadSign(id);
  }, [id]);

  const loadSign = async (signId: string) => {
    setLoading(true);
    try {
      const data = await getSignById(signId);
      setSign(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const player = useVideoPlayer(sign?.video_url ?? '', (p) => {
    p.loop = true;
    p.play();
  });

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={AppColors.primary} />
      </View>
    );
  }

  if (!sign) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={40} color={AppColors.textMuted} />
        <Text style={styles.errorText}>Sign not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{
        title: sign.display_name,
        headerShown: true,
        headerStyle: { backgroundColor: AppColors.background },
        headerTintColor: AppColors.textPrimary,
        headerTitleStyle: { fontWeight: '800' },
      }} />

      <View style={styles.videoCard}>
        <VideoView style={styles.video} player={player} fullscreenOptions={{ enable: true }} />
        <View style={styles.videoHint}>
          <Ionicons name="play-circle-outline" size={16} color="#FFFFFF" />
          <Text style={styles.videoHintText}>Looping example • tap fullscreen to focus</Text>
        </View>
      </View>

      <View style={styles.infoBlock}>
        {sign.category && (
          <View style={styles.categoryBadge}>
            <Ionicons name="pricetag-outline" size={12} color={AppColors.secondary} />
            <Text style={styles.categoryBadgeText}>{sign.category}</Text>
          </View>
        )}
        <Text style={styles.title}>{sign.display_name}</Text>
        {!!sign.urdu_word && <Text style={styles.urduTitle}>{sign.urdu_word}</Text>}
        {!!sign.transliteration && <Text style={styles.translit}>{sign.transliteration}</Text>}
        {sign.variant > 1 && <Text style={styles.variantText}>Variant {sign.variant}</Text>}
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.85}>
        <Ionicons name="arrow-back-outline" size={18} color={AppColors.textPrimary} />
        <Text style={styles.backButtonText}>Back to Dictionary</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background, padding: Spacing.lg, paddingTop: 40 },
  centerContainer: {
    flex: 1,
    backgroundColor: AppColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  videoCard: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  video: { width: '100%', height: 300 },
  videoHint: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(7,20,18,0.74)',
  },
  videoHintText: { color: '#FFFFFF', fontSize: FontSize.xs, fontWeight: '700' },
  infoBlock: { marginTop: Spacing.lg, alignItems: 'center' },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(43, 196, 138, 0.14)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
    gap: 5,
  },
  categoryBadgeText: { color: AppColors.secondary, fontSize: FontSize.xs, fontWeight: '600' },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: AppColors.textPrimary,
    textAlign: 'center',
  },
  urduTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: AppColors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
  },
  translit: {
    fontSize: FontSize.sm,
    color: AppColors.textMuted,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 2,
  },
  variantText: {
    fontSize: FontSize.sm,
    color: AppColors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  practiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    backgroundColor: '#00875A',
    height: 52,
    borderRadius: Radius.md,
    shadowColor: '#00875A',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  practiceButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: FontSize.sm,
    letterSpacing: 0.3,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    paddingVertical: 14,
    borderRadius: Radius.md,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  backButtonText: { color: AppColors.textPrimary, fontWeight: '600' },
  errorText: { color: AppColors.textPrimary, fontSize: FontSize.md },
});