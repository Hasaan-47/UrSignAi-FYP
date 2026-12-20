import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Feature, Theme } from '../../constants/theme';
import { PressableScale } from '../ui/PressableScale';

const F = Feature.assistant;
import type { ChatSign } from '../../services/chatApi';
import { Pause, Play } from 'phosphor-react-native';

/**
 * Compact sign pill inside a bot bubble.
 * Video player only mounts when the user taps a tile so scrolling stays smooth.
 */
export function SignTile({
  sign,
  active,
  onPress,
}: {
  sign: ChatSign;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      style={[styles.tile, active && styles.tileActive]}
      accessibilityRole="button"
      accessibilityLabel={`${active ? 'Hide' : 'Watch'} sign for ${sign.display_name ?? sign.word}`}
    >
      {active ? (
        <Pause size={22} color="#FFFFFF" weight="duotone" />
      ) : (
        <Play size={22} color={F.solid} weight="duotone" />
      )}
      <View>
        <Text style={[styles.tileEn, active && { color: Theme.textWhite }]}>
          {sign.display_name ?? sign.word}
        </Text>
        {!!sign.urdu_word && (
          <Text style={[styles.tileUr, active && { color: 'rgba(255,255,255,0.85)' }]}>
            {sign.urdu_word}
          </Text>
        )}
      </View>
    </PressableScale>
  );
}

/** Inline looping sign video player shown below the tiles when a tile is active. */
export function SignPlayer({ sign }: { sign: ChatSign }) {
  const player = useVideoPlayer(sign.video_url ?? null, (p) => {
    p.loop = true;
    p.play();
  });

  return (
    <View style={styles.playerWrap}>
      <View style={styles.videoBox}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          fullscreenOptions={{ enable: true }}
          nativeControls={false}
        />
      </View>
      {!!sign.transliteration && (
        <Text style={styles.translit}>{sign.transliteration}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: F.tint,
    borderRadius: 14,
    paddingLeft: 10,
    paddingRight: 14,
    minHeight: 48,
    marginRight: 8,
    gap: 10,
  },
  tileActive: {
    backgroundColor: F.solid,
  },
  tileEn: {
    color: Theme.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  tileUr: {
    color: F.solid,
    fontSize: 14,
    marginTop: 1,
  },
  playerWrap: { marginTop: 10 },
  videoBox: {
    backgroundColor: Theme.camera,
    borderRadius: 14,
    overflow: 'hidden',
    aspectRatio: 16 / 9,
    width: '100%',
  },
  video: { width: '100%', height: '100%' },
  translit: {
    color: Theme.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
  },
});
