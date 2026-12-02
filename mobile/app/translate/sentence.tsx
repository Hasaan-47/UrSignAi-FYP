import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowClockwise, CaretLeft, ChatText, SpeakerHigh, SpeakerSlash, Sparkle, VideoCamera, Warning, X,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Feature, Theme } from '@/constants/theme';
import { Enter, Pop, haptic } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing } from '../../constants/app-theme';
import { buildSentence, SentenceResult, SentenceWordInput } from '../../services/sentenceApi';
import { hasUrduVoice, speak, stopSpeaking } from '../../lib/speech';

interface KeyedWord extends SentenceWordInput {
  key: string;
}

export default function SentenceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ chips?: string }>();

  const initialWords = useMemo<KeyedWord[]>(() => {
    try {
      const parsed = JSON.parse(params.chips ?? '[]') as SentenceWordInput[];
      return parsed.map((w, i) => ({ ...w, key: `${i}_${w.word}` }));
    } catch {
      return [];
    }
  }, [params.chips]);

  const [words, setWords] = useState<KeyedWord[]>(initialWords);
  const [result, setResult] = useState<SentenceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState<'ur' | 'en' | null>(null);
  const [urduVoice, setUrduVoice] = useState<boolean | null>(null);

  const requestIdRef = useRef(0);
  const speakIdRef = useRef(0);

  const build = useCallback(async (list: KeyedWord[]) => {
    stopSpeaking();
    speakIdRef.current += 1;
    setSpeaking(null);

    if (list.length === 0) {
      setResult(null);
      setLoading(false);
      return;
    }
    const id = ++requestIdRef.current;
    setLoading(true);
    const r = await buildSentence(list);
    if (id !== requestIdRef.current) return; // a newer request replaced this one
    setResult(r);
    setLoading(false);
  }, []);

  useEffect(() => {
    build(initialWords);
    hasUrduVoice().then(setUrduVoice);
    return () => {
      requestIdRef.current += 1;
      speakIdRef.current += 1;
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeWord = (key: string) => {
    const next = words.filter((w) => w.key !== key);
    setWords(next);
    build(next);
  };

  const onSpeak = (lang: 'ur' | 'en') => {
    if (!result) return;
    if (speaking === lang) {
      speakIdRef.current += 1;
      stopSpeaking();
      setSpeaking(null);
      return;
    }
    const id = ++speakIdRef.current;
    haptic.press();
    setSpeaking(lang);
    speak(lang === 'ur' ? result.urdu : result.english, lang === 'ur' ? 'ur-PK' : 'en-US', () => {
      if (speakIdRef.current === id) setSpeaking(null);
    });
  };

  const isAi = result?.source === 'gemini';

  const disabledSpeak = !result || loading;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Icon as={CaretLeft} size="md" color={Theme.textPrimary} weight="bold" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Your Sentence</Text>
          <Text style={styles.topSub}>Module 5 · Sign to Voice</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: Spacing.md, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Signed words */}
        <Enter index={0}>
        <Text style={styles.sectionTitle}>Signed words ({words.length})</Text>
        {words.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No words left. Go back and sign again.</Text>
          </View>
        ) : (
          <View style={styles.chipWrap}>
            {words.map((w, i) => (
              <Pop key={w.key} from={0.85} delay={i * 40} style={styles.chip}>
                <View style={styles.indexBadge}>
                  <Text style={styles.indexText}>{i + 1}</Text>
                </View>
                <View>
                  <Text style={styles.chipUrdu}>{w.urdu}</Text>
                  <Text style={styles.chipEnglish}>{w.english}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => removeWord(w.key)}
                  hitSlop={12}
                  style={styles.chipRemove}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${w.english}`}
                >
                  <Icon as={X} size={12} color={Theme.textSecondary} weight="bold" />
                </TouchableOpacity>
              </Pop>
            ))}
          </View>
        )}
        </Enter>

        {/* Sentence card */}
        <Pop delay={120} style={styles.sentenceCard}>
          <LinearGradient
            colors={[Feature.voice.from, Feature.voice.to]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.sentenceAccent}
          />
          <View style={styles.sentenceHeader}>
            <Icon as={ChatText} size="sm" color={Feature.voice.solid} weight="duotone" />
            <Text style={styles.sentenceHeaderText}>Sentence</Text>
            {result && !loading && (
              <View style={[styles.sourceBadge, isAi ? styles.sourceAi : styles.sourcePlain]}>
                {isAi && <Icon as={Sparkle} size={12} color={Theme.indigo} weight="fill" />}
                <Text style={[styles.sourceText, { color: isAi ? Theme.indigo : Theme.accentAmber }]}>
                  {isAi ? 'AI-polished' : 'Simple join'}
                </Text>
              </View>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Theme.primary} />
              <Text style={styles.loadingText}>Building sentence...</Text>
            </View>
          ) : result ? (
            <>
              <Text style={styles.sentenceUrdu}>{result.urdu}</Text>
              <Text style={styles.sentenceEnglish}>{result.english}</Text>
              {!isAi && (
                <Text style={styles.fallbackHint}>
                  AI sentence builder was not available, so your words are joined in the order you signed them.
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.sentenceEnglish}>Nothing to show yet.</Text>
          )}
        </Pop>

        {/* Speak buttons */}
        <Enter index={2}>
        <View style={styles.actionRow}>
          <PressableScale
            scaleTo={0.96}
            style={{ flex: 1 }}
            disabled={disabledSpeak}
            onPress={() => onSpeak('ur')}
            accessibilityRole="button"
            accessibilityLabel={speaking === 'ur' ? 'Stop Urdu speech' : 'Speak Urdu'}
          >
            <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
              <Icon as={speaking === 'ur' ? SpeakerSlash : SpeakerHigh} size="md" color={Theme.textWhite} />
              <Text style={styles.primaryBtnText}>{speaking === 'ur' ? 'Stop' : 'Speak Urdu'}</Text>
            </LinearGradient>
          </PressableScale>
          <PressableScale
            scaleTo={0.96}
            style={[styles.secondaryBtn, { flex: 1 }]}
            disabled={disabledSpeak}
            onPress={() => onSpeak('en')}
            accessibilityRole="button"
            accessibilityLabel={speaking === 'en' ? 'Stop English speech' : 'Speak English'}
          >
            <Icon as={speaking === 'en' ? SpeakerSlash : SpeakerHigh} size="md" color={Feature.voice.solid} />
            <Text style={styles.secondaryBtnText}>{speaking === 'en' ? 'Stop' : 'Speak English'}</Text>
          </PressableScale>
        </View>

        {urduVoice === false && (
          <View style={styles.voiceNote}>
            <Icon as={Warning} size="md" color={Theme.warning} />
            <Text style={styles.voiceNoteText}>
              No Urdu voice found on this phone. Install it from Settings → Language → Text-to-speech output →
              Google Text-to-speech → Install voice data → Urdu. The English voice works without it.
            </Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <PressableScale
            scaleTo={0.96}
            style={[styles.outlineBtn, { flex: 1 }]}
            disabled={words.length === 0 || loading}
            onPress={() => build(words)}
            accessibilityRole="button"
            accessibilityLabel="Rebuild sentence"
          >
            <Icon as={ArrowClockwise} size="md" color={Theme.textPrimary} />
            <Text style={styles.outlineBtnText}>Rebuild</Text>
          </PressableScale>
          <PressableScale
            scaleTo={0.96}
            style={[styles.outlineBtn, { flex: 1 }]}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back to signing"
          >
            <Icon as={VideoCamera} size="md" color={Theme.textPrimary} />
            <Text style={styles.outlineBtnText}>Back to signing</Text>
          </PressableScale>
        </View>
        </Enter>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Theme.border, alignItems: 'center', justifyContent: 'center',
    ...Theme.cardShadow,
  },
  topTitle: { color: Theme.textPrimary, fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  topSub: { color: Theme.textSecondary, fontSize: 13 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: Theme.textSecondary, marginTop: Spacing.sm, marginBottom: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 6, paddingVertical: 6,
    borderRadius: Radius.pill, borderWidth: 1, backgroundColor: Feature.voice.tint, borderColor: Theme.primarySoft,
  },
  indexBadge: { width: 22, height: 22, borderRadius: 11, backgroundColor: Theme.surface, alignItems: 'center', justifyContent: 'center' },
  indexText: { fontSize: 11, fontWeight: '700', color: Theme.textSecondary, fontVariant: ['tabular-nums'] },
  chipUrdu: { fontSize: 16, fontWeight: '700', color: Theme.textPrimary },
  chipEnglish: { fontSize: 12, fontWeight: '500', color: Theme.textSecondary },
  chipRemove: {
    width: 24, height: 24, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyBox: { padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: Theme.borderStrong, alignItems: 'center' },
  emptyText: { fontSize: 13, fontWeight: '500', color: Theme.textMuted },
  sentenceCard: {
    marginTop: Spacing.md, backgroundColor: Theme.surface, borderRadius: 18, overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: Theme.border, padding: 18, paddingTop: 22, ...Theme.cardShadow,
  },
  sentenceAccent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  sentenceHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  sentenceHeaderText: { fontSize: 13, fontWeight: '600', color: Feature.voice.solid },
  sourceBadge: {
    marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
  },
  sourceAi: { backgroundColor: Theme.indigoLight },
  sourcePlain: { backgroundColor: Theme.accentAmberLight },
  sourceText: { fontSize: 12, fontWeight: '600' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  loadingText: { color: Theme.textSecondary, fontSize: 14, fontWeight: '500' },
  sentenceUrdu: {
    fontSize: 26, fontWeight: '700', color: Theme.textPrimary, textAlign: 'right',
    writingDirection: 'rtl', marginTop: 4, lineHeight: 42,
  },
  sentenceEnglish: { fontSize: 16, fontWeight: '500', color: Theme.textSecondary, marginTop: 6 },
  fallbackHint: { fontSize: 13, color: Theme.warning, marginTop: 10, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: Spacing.md },
  primaryBtn: {
    height: 52, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16,
  },
  primaryBtnText: { color: Theme.textWhite, fontSize: 15, fontWeight: '600' },
  secondaryBtn: {
    minHeight: 52, borderRadius: 16, backgroundColor: Theme.surface, borderWidth: 1.5, borderColor: Feature.voice.solid,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12,
  },
  secondaryBtnText: { color: Feature.voice.solid, fontSize: 15, fontWeight: '600' },
  outlineBtn: {
    minHeight: 52, borderRadius: 16, backgroundColor: Theme.surface, borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.borderStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingHorizontal: 12,
  },
  outlineBtnText: { color: Theme.textPrimary, fontSize: 15, fontWeight: '600' },
  voiceNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: Spacing.md,
    backgroundColor: Theme.warningLight, borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#FDE7B0',
  },
  voiceNoteText: { flex: 1, color: '#92400E', fontSize: 13, lineHeight: 19 },
});
