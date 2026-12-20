import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSignById, Sign } from '@/services/signsApi';
import { Feature, Theme } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Enter } from '@/components/ui/Motion';

const F = Feature.dictionary;
import { Glyph } from '@/components/ui/Glyph';
import { ArrowsOut, Tag, VideoCameraSlash, WarningCircle } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';

export default function SignDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  const header = (
    <View style={styles.topBar}>
      <PressableScale scaleTo={0.92} style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
        <Glyph name="back" size={18} color={Theme.textPrimary} weight={2} />
      </PressableScale>
      <Text style={styles.topBarTitle}>Dictionary</Text>
      <View style={{ width: 44 }} />
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        {header}
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={Theme.primary} />
        </View>
      </View>
    );
  }

  if (!sign) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        {header}
        <View style={styles.centerContainer}>
          <Icon as={WarningCircle} size={44} color={Theme.danger} weight="duotone" style={{ marginBottom: 6 }} />
          <Text style={styles.errorTitle}>Sign not found</Text>
          <Text style={styles.errorText}>It may have been removed from the dictionary.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <Stack.Screen options={{ headerShown: false, title: sign.display_name }} />
      {header}

      <Enter index={0} style={styles.videoCard}>
        {sign.video_url ? (
          <>
            <VideoView style={styles.video} player={player} contentFit="cover" fullscreenOptions={{ enable: true }} />
            <View style={styles.videoHint}>
              <Icon as={ArrowsOut} size="xs" color="#FFFFFF" />
              <Text style={styles.videoHintText}>Looping example · tap fullscreen to focus</Text>
            </View>
          </>
        ) : (
          <View style={[styles.video, styles.videoEmpty]}>
            <Icon as={VideoCameraSlash} size={40} color="rgba(255,255,255,0.85)" weight="duotone" style={{ marginBottom: 12 }} />
            <Text style={styles.videoEmptyText}>No video available</Text>
            <Text style={styles.videoEmptySub}>This sign's reference clip isn't loaded yet.</Text>
          </View>
        )}
      </Enter>

      <Enter index={1} style={styles.infoBlock}>
        {!!sign.category && (
          <View style={styles.categoryChip}>
            <Icon as={Tag} size="sm" color={F.solid} weight="duotone" />
            <Text style={styles.categoryChipText}>{sign.category}</Text>
          </View>
        )}
        <Text style={styles.title}>{sign.display_name}</Text>
        {!!sign.urdu_word && <Text style={styles.urduTitle}>{sign.urdu_word}</Text>}
        {!!sign.transliteration && <Text style={styles.translit}>{sign.transliteration}</Text>}
        {sign.variant > 1 && <Text style={styles.variantText}>Variant {sign.variant}</Text>}
      </Enter>

      <Enter index={2}>
        <PressableScale scaleTo={0.96} onPress={() => router.back()} accessibilityRole="button">
          <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.backButton}>
            <Text style={styles.backButtonText}>Back to Dictionary</Text>
          </LinearGradient>
        </PressableScale>
      </Enter>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background, paddingHorizontal: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 6 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.surface,
    alignItems: 'center', justifyContent: 'center', ...Theme.cardShadow,
  },
  topBarTitle: { fontSize: 16, fontWeight: '600', color: Theme.textPrimary },

  videoCard: {
    borderRadius: 22, overflow: 'hidden', backgroundColor: Theme.camera, ...Theme.raisedShadow,
  },
  video: { width: '100%', aspectRatio: 16 / 9 },
  videoEmpty: { alignItems: 'center', justifyContent: 'center' },
  videoEmptyText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  videoEmptySub: { color: Theme.onCameraMuted, fontSize: 13, marginTop: 4 },
  videoHint: {
    position: 'absolute', left: 12, bottom: 12,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    backgroundColor: Theme.cameraGlass,
  },
  videoHintText: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },

  infoBlock: { marginTop: 28, alignItems: 'center' },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  categoryChipText: { fontSize: 13, fontWeight: '700', color: F.solid, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: {
    fontSize: 34, lineHeight: 40, fontWeight: '700', color: Theme.textPrimary,
    textAlign: 'center', letterSpacing: -0.6,
  },
  urduTitle: {
    fontSize: 28, fontWeight: '600', color: Theme.textSecondary,
    textAlign: 'center', writingDirection: 'rtl', marginTop: 6,
  },
  translit: { fontSize: 14, color: Theme.textMuted, textAlign: 'center', marginTop: 4 },
  variantText: { fontSize: 13, color: Theme.textMuted, textAlign: 'center', marginTop: 4 },

  backButton: {
    alignItems: 'center', justifyContent: 'center', marginTop: 32, minHeight: 52, borderRadius: 16,
  },
  backButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  errorTitle: { color: Theme.textPrimary, fontSize: 17, fontWeight: '600' },
  errorText: { color: Theme.textSecondary, fontSize: 14 },
});
