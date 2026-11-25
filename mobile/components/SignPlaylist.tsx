import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import type { SignClip } from '../services/textToSignApi';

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

  if (!playable.length) return null;
  const current = playable[index];

  return (
    <View style={styles.wrap}>
      <View style={styles.videoBox}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="contain"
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
          <TouchableOpacity
            key={`${c.sign_id}-${i}`}
            onPress={() => goTo(i)}
            style={[styles.chip, i === index && styles.chipActive]}
          >
            <Text style={[styles.chipText, i === index && styles.chipTextActive]}>
              {c.display_name ?? c.word}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.replay} onPress={() => goTo(0)}>
        <Ionicons name={finished ? 'refresh' : 'play-skip-back'} size={18} color="#fff" />
        <Text style={styles.replayText}>{finished ? 'Replay all' : 'Restart'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 16 },
  videoBox: {
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    aspectRatio: 3 / 4,
    width: '100%',
  },
  video: { width: '100%', height: '100%' },
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  labelBox: { alignItems: 'center', marginTop: 14 },
  english: { color: '#fff', fontSize: 20, fontWeight: '700' },
  urdu: { color: '#7dd3fc', fontSize: 24, marginTop: 4 },
  translit: { color: '#9ca3af', fontSize: 14, marginTop: 2 },
  chips: { paddingVertical: 14, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1f2937',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { color: '#9ca3af', fontSize: 14 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  replay: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#374151',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
  },
  replayText: { color: '#fff', fontWeight: '600' },
});