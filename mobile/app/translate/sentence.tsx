import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColors, FontSize, Radius, Spacing, Shadow } from '../../constants/app-theme';
import { buildSentence, SentenceResult, SentenceWordInput } from '../../services/sentenceApi';
import { hasUrduVoice, speak, stopSpeaking } from '../../lib/speech';

const MINT_BORDER = '#BFE8D4';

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
    setSpeaking(lang);
    speak(lang === 'ur' ? result.urdu : result.english, lang === 'ur' ? 'ur-PK' : 'en-US', () => {
      if (speakIdRef.current === id) setSpeaking(null);
    });
  };

  const isAi = result?.source === 'gemini';

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={AppColors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Your Sentence</Text>
          <Text style={styles.topSub}>Module 5 • Sign to Voice</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: Spacing.md, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Signed words */}
        <Text style={styles.sectionTitle}>Signed words ({words.length})</Text>
        {words.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No words left. Go back and sign again.</Text>
          </View>
        ) : (
          <View style={styles.chipWrap}>
            {words.map((w, i) => (
              <View key={w.key} style={styles.chip}>
                <View style={styles.indexBadge}>
                  <Text style={styles.indexText}>{i + 1}</Text>
                </View>
                <View>
                  <Text style={styles.chipUrdu}>{w.urdu}</Text>
                  <Text style={styles.chipEnglish}>{w.english}</Text>
                </View>
                <TouchableOpacity onPress={() => removeWord(w.key)} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={AppColors.textSecondary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Sentence card */}
        <View style={styles.sentenceCard}>
          <View style={styles.sentenceHeader}>
            <Ionicons name="chatbubble-ellipses" size={18} color={AppColors.primary} />
            <Text style={styles.sentenceHeaderText}>Sentence</Text>
            {result && !loading && (
              <View style={[styles.sourceBadge, isAi ? styles.sourceAi : styles.sourcePlain]}>
                <Text style={styles.sourceText}>{isAi ? 'AI-polished' : 'Simple join'}</Text>
              </View>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={AppColors.primary} />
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
        </View>

        {/* Speak buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.primaryBtn, { flex: 1 }, (!result || loading) && { opacity: 0.5 }]}
            disabled={!result || loading}
            onPress={() => onSpeak('ur')}
            activeOpacity={0.88}
          >
            <Ionicons name={speaking === 'ur' ? 'stop-circle' : 'volume-high'} size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>{speaking === 'ur' ? 'Stop' : 'Speak Urdu'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1 }, (!result || loading) && { opacity: 0.5 }]}
            disabled={!result || loading}
            onPress={() => onSpeak('en')}
            activeOpacity={0.88}
          >
            <Ionicons
              name={speaking === 'en' ? 'stop-circle' : 'volume-medium'}
              size={18}
              color={AppColors.primary}
            />
            <Text style={styles.secondaryBtnText}>{speaking === 'en' ? 'Stop' : 'Speak English'}</Text>
          </TouchableOpacity>
        </View>

        {urduVoice === false && (
          <View style={styles.voiceNote}>
            <Ionicons name="warning-outline" size={16} color="#B45309" />
            <Text style={styles.voiceNoteText}>
              No Urdu voice found on this phone. Install it from Settings → Language → Text-to-speech output →
              Google Text-to-speech → Install voice data → Urdu. The English voice works without it.
            </Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { flex: 1 }, (words.length === 0 || loading) && { opacity: 0.5 }]}
            disabled={words.length === 0 || loading}
            onPress={() => build(words)}
            activeOpacity={0.88}
          >
            <Ionicons name="refresh" size={16} color={AppColors.primary} />
            <Text style={styles.secondaryBtnText}>Rebuild</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => router.back()} activeOpacity={0.88}>
            <Ionicons name="videocam" size={16} color={AppColors.primary} />
            <Text style={styles.secondaryBtnText}>Back to signing</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: AppColors.surface, borderWidth: 1, borderColor: AppColors.border, alignItems: 'center', justifyContent: 'center' },
  topTitle: { color: AppColors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  topSub: { color: AppColors.textSecondary, fontSize: FontSize.xs },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: AppColors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: Spacing.sm, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 10, paddingVertical: 8, borderRadius: Radius.pill, borderWidth: 1.5, backgroundColor: '#F0FDF4', borderColor: '#86EFAC' },
  indexBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.06)', alignItems: 'center', justifyContent: 'center' },
  indexText: { fontSize: 10, fontWeight: '800', color: AppColors.textSecondary },
  chipUrdu: { fontSize: 15, fontWeight: '800', color: AppColors.textPrimary },
  chipEnglish: { fontSize: 11, fontWeight: '600', color: AppColors.textSecondary },
  emptyBox: { padding: 16, borderRadius: Radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: AppColors.border, alignItems: 'center' },
  emptyText: { fontSize: 12, fontWeight: '600', color: AppColors.textMuted },
  sentenceCard: { marginTop: Spacing.md, backgroundColor: AppColors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: MINT_BORDER, padding: 16, ...Shadow },
  sentenceHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  sentenceHeaderText: { fontSize: 12, fontWeight: '800', color: AppColors.primary, textTransform: 'uppercase' },
  sourceBadge: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  sourceAi: { backgroundColor: '#DCFCE7' },
  sourcePlain: { backgroundColor: '#FEF3C7' },
  sourceText: { fontSize: 10, fontWeight: '800', color: '#334155' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  loadingText: { color: AppColors.textSecondary, fontSize: FontSize.sm, fontWeight: '600' },
  sentenceUrdu: { fontSize: 24, fontWeight: '800', color: AppColors.textPrimary, textAlign: 'right', writingDirection: 'rtl', marginTop: 4, lineHeight: 40 },
  sentenceEnglish: { fontSize: 15, fontWeight: '600', color: AppColors.textSecondary, marginTop: 6 },
  fallbackHint: { fontSize: 11, color: '#B45309', marginTop: 10, lineHeight: 16 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: Spacing.md },
  primaryBtn: { height: 52, borderRadius: Radius.md, backgroundColor: AppColors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  primaryBtnText: { color: '#FFFFFF', fontSize: FontSize.sm, fontWeight: '800' },
  secondaryBtn: { height: 52, borderRadius: Radius.md, backgroundColor: AppColors.primaryLight, borderWidth: 1.5, borderColor: MINT_BORDER, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  secondaryBtnText: { color: AppColors.primary, fontSize: FontSize.sm, fontWeight: '800' },
  voiceNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: Spacing.md, backgroundColor: '#FFFBEB', borderRadius: Radius.md, borderWidth: 1, borderColor: '#FDE68A', padding: 12 },
  voiceNoteText: { flex: 1, color: '#92400E', fontSize: FontSize.xs, lineHeight: 18 },
});