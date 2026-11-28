import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/theme';
import type { ChatSign } from '../../services/chatApi';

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
    <TouchableOpacity
      onPress={onPress}
      style={[styles.tile, active && styles.tileActive]}
      activeOpacity={0.8}
    >
      <Ionicons
        name={active ? 'pause-circle' : 'play-circle'}
        size={22}
        color={active ? Theme.textWhite : Theme.primary}
      />
      <View style={{ marginLeft: 8 }}>
        <Text style={[styles.tileEn, active && { color: Theme.textWhite }]}>
          {sign.display_name ?? sign.word}
        </Text>
        {!!sign.urdu_word && (
          <Text style={[styles.tileUr, active && { color: '#D1FAE5' }]}>
            {sign.urdu_word}
          </Text>
        )}
      </View>
    </TouchableOpacity>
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
          contentFit="contain"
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
    backgroundColor: Theme.surfaceAlt,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  tileActive: {
    backgroundColor: Theme.primary,
    borderColor: Theme.primary,
  },
  tileEn: {
    color: Theme.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  tileUr: {
    color: Theme.primary,
    fontSize: 14,
    marginTop: 1,
  },
  playerWrap: { marginTop: 10 },
  videoBox: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    overflow: 'hidden',
    aspectRatio: 3 / 4,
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
