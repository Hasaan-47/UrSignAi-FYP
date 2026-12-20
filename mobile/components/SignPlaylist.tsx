import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Feature, Theme } from '../constants/theme';
import { PressableScale } from './ui/PressableScale';

const F = Feature.textToSign;
import type { SignClip } from '../services/textToSignApi';
import { ArrowCounterClockwise, Play, VideoCameraSlash } from 'phosphor-react-native';
import { Icon } from './ui/Icon';

type Props = { clips: SignClip[] };

export default function SignPlaylist({ clips }: Props) {
  // sirf wo clips jinki video available hai
  const playable = clips.filter((c) => !!c.video_url);

  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const indexRef = useRef(0);
  const clipsRef = useRef(playable);
  clipsRef.current = playable;

  const player = useVideoPlayer(playable[0]?.video_url ?? null, (p) => {
    p.loop = false;
    p.play();
  });

  const goTo = useCallback(
    (i: number) => {
      const clip = clipsRef.current[i];
      if (!clip?.video_url) return;
      indexRef.current = i;
      setIndex(i);
      setFinished(false);
      player.replace(clip.video_url);
      player.play();
    },
    [player]
  );

  // ek video khatam -> agli video
  useEffect(() => {
    const sub = player.addListener('playToEnd', () => {
      const next = indexRef.current + 1;
      if (next < clipsRef.current.length) goTo(next);
      else setFinished(true);
    });
    return () => sub.remove();
  }, [player, goTo]);

  // nayi search aaye to shuru se
  useEffect(() => {
    if (playable.length) goTo(0);
  }, [clips]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!playable.length) {
    // Matches found but no clips available yet: still list the matched signs.
    if (!clips.length) return null;
    return (
      <View style={styles.wrap}>
        <View style={[styles.videoBox, styles.emptyBox]}>
          <Icon as={VideoCameraSlash} size={40} color="rgba(255,255,255,0.85)" weight="duotone" style={{ marginBottom: 10 }} />
          <Text style={styles.emptyTitle}>Videos unavailable</Text>
          <Text style={styles.emptySub}>The matched signs are listed below.</Text>
        </View>
        <View style={styles.chipsWrap}>
          {clips.map((c, i) => (
            <View key={`${c.sign_id}-${i}`} style={styles.chip}>
              <Text style={styles.chipText}>{c.display_name ?? c.word}</Text>
              {!!c.urdu_word && <Text style={styles.chipUrdu}>{c.urdu_word}</Text>}
            </View>
          ))}
        </View>
      </View>
    );
  }
  const current = playable[index];

  return (
    <View style={styles.wrap}>
      <View style={styles.videoBox}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          fullscreenOptions={{ enable: true }}
          nativeControls={false}
        />
        <View style={styles.counter}>
          <Text style={styles.counterText}>
            {index + 1} / {playable.length}
          </Text>
        </View>
      </View>

      <View style={styles.labelBox}>
        <Text style={styles.english}>{current.display_name ?? current.word}</Text>
        {!!current.urdu_word && <Text style={styles.urdu}>{current.urdu_word}</Text>}
        {!!current.transliteration && (
          <Text style={styles.translit}>{current.transliteration}</Text>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {playable.map((c, i) => (
          <PressableScale
            key={`${c.sign_id}-${i}`}
            scaleTo={0.95}
            onPress={() => goTo(i)}
            style={[styles.chip, i === index && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: i === index }}
          >
            {i === index && <Play size={12} color="#FFFFFF" weight="fill" />}
            <Text style={[styles.chipText, i === index && styles.chipTextActive]}>
              {c.display_name ?? c.word}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>

      <PressableScale scaleTo={0.95} style={styles.replay} onPress={() => goTo(0)} accessibilityRole="button">
        <Icon as={ArrowCounterClockwise} size="sm" color={F.solid} weight="bold" />
        <Text style={styles.replayText}>{finished ? 'Replay all' : 'Restart'}</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 16 },
  videoBox: {
    backgroundColor: Theme.camera,
    borderRadius: 22,
    overflow: 'hidden',
    aspectRatio: 16 / 9,
    width: '100%',
  },
  video: { width: '100%', height: '100%' },
  counter: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  counterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  labelBox: { alignItems: 'center', marginTop: 16 },
  english: { color: Theme.textPrimary, fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
  urdu: { color: Theme.textSecondary, fontSize: 22, marginTop: 4 },
  translit: { color: Theme.textMuted, fontSize: 14, marginTop: 2 },
  chips: { paddingVertical: 14, gap: 8 },
  emptyBox: { aspectRatio: 16 / 10, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  emptySub: { color: Theme.onCameraMuted, fontSize: 13, marginTop: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chipUrdu: { color: Theme.textMuted, fontSize: 13 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Theme.surface,
    ...Theme.cardShadow,
  },
  chipActive: { backgroundColor: F.solid },
  chipText: { color: Theme.textSecondary, fontSize: 14 },
  chipTextActive: { color: '#FFFFFF', fontWeight: '600' },
  replay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    alignSelf: 'center',
    backgroundColor: F.tint,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  replayText: { color: F.solid, fontWeight: '700' },
});
