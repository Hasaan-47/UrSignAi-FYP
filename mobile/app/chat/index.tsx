import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph } from '../../components/ui/Glyph';
import {
  ArrowUp, ChatCircleDots, Compass, Flame, GraduationCap, HandWaving, Lightbulb, Sparkle, Users,
} from 'phosphor-react-native';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { Icon } from '../../components/ui/Icon';
import { Enter, TypingDots, haptic } from '../../components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { PressableScale } from '../../components/ui/PressableScale';

import { Feature, Palette, Theme } from '../../constants/theme';

const F = Feature.assistant;
import ChatBubble from '../../components/chat/ChatBubble';
import { useChatHistory, ChatMessage } from '../../hooks/useChatHistory';
import { sendChatMessage } from '../../services/chatApi';

const MAX_CHARS = 300; // matches backend guard limit

const CAPABILITIES: { label: string; icon: PhosphorIcon }[] = [
  { label: 'PSL signs', icon: HandWaving },
  { label: 'App guide', icon: Compass },
  { label: 'Deaf tips', icon: Users },
  { label: 'Progress', icon: Flame },
];

const SUGGESTIONS: { title: string; query: string; icon: PhosphorIcon; color: string }[] = [
  { title: 'How do I use the app?', query: 'How do I use the app?', icon: Compass, color: Palette.blue600 },
  { title: 'Show me the sign for water', query: 'Show me the sign for water', icon: HandWaving, color: Palette.emerald700 },
  { title: 'Tips for talking with Deaf people', query: 'How should I communicate with Deaf people?', icon: Users, color: Palette.violet600 },
  { title: 'What is my current streak?', query: 'What is my current streak?', icon: Flame, color: Palette.orange500 },
  { title: 'How do I start learning signs?', query: 'How do I start learning signs?', icon: GraduationCap, color: Palette.indigo600 },
];

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { messages, ready, addMessage, clearHistory, getRecentHistory } = useChatHistory();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [androidKbHeight, setAndroidKbHeight] = useState(0);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  // Explicit Android keyboard listener avoids the React Native KeyboardAvoidingView
  // bug where closing the keyboard leaves stale blank space at the bottom.
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setAndroidKbHeight(e.endCoordinates?.height ?? 0);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKbHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const nearLimit = input.length > MAX_CHARS * 0.85;
  const navPad = Math.max(insets.bottom, 12);
  // When keyboard is open on Android, keyboard covers the nav bar so no extra navPad needed
  // Edge-to-edge Android doesn't resize the window for the keyboard, so lift the
  // composer by the keyboard height ourselves (iOS is handled by KeyboardAvoidingView).
  const composerBottomPad = Platform.OS === 'android' && androidKbHeight > 0 ? androidKbHeight + 8 : navPad;

  const toggleSign = useCallback((key: string) => {
    setActiveKey((prev) => (prev === key ? null : key));
  }, []);

  const send = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || sending) return;

      haptic.press();
      setInput('');

      const userMsg: ChatMessage = {
        id: newId(),
        role: 'user',
        text,
        ts: Date.now(),
      };
      addMessage(userMsg);
      setSending(true);

      try {
        const history = getRecentHistory(6);
        const result = await sendChatMessage(text, history);

        addMessage({
          id: newId(),
          role: 'assistant',
          text: result.reply,
          signs: result.attached_signs,
          suggestedPrompts: result.suggested_prompts,
          ts: Date.now(),
        });
      } catch (err: any) {
        addMessage({
          id: newId(),
          role: 'assistant',
          text: err?.message ?? 'Something went wrong. Please try again.',
          isError: true,
          ts: Date.now(),
        });
      } finally {
        setSending(false);
      }
    },
    [input, sending, addMessage, getRecentHistory],
  );

  const confirmClear = () =>
    Alert.alert('Start a new chat?', 'Your current conversation will be cleared.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'New Chat', style: 'destructive', onPress: clearHistory },
    ]);

  const content = (
    <View
      style={[
        styles.container,
        Platform.OS === 'android' && androidKbHeight > 0
          ? { paddingBottom: androidKbHeight }
          : null,
      ]}
    >
      {!ready ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.primary} />
        </View>
      ) : messages.length === 0 ? (
        /* ── Empty State ── */
        <ScrollView
          contentContainerStyle={styles.empty}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Enter index={0} style={styles.heroCard}>
            <Icon as={Sparkle} size={44} color={F.solid} weight="duotone" style={{ marginBottom: 12 }} />
            <Text style={styles.heroEyebrow}>Assistant</Text>
            <Text style={styles.heroTitle}>How can I help?</Text>
            <Text style={styles.heroSubtitle}>
              Ask me about PSL signs, app features, Deaf communication tips, or your progress. English, Urdu, or Roman Urdu — all welcome!
            </Text>
            <View style={styles.capRow}>
              {CAPABILITIES.map((c) => (
                <View key={c.label} style={styles.capChip}>
                  <Icon as={c.icon} size="sm" color={F.solid} weight="duotone" />
                  <Text style={styles.capChipText}>{c.label}</Text>
                </View>
              ))}
            </View>
          </Enter>

          <View style={styles.suggestSection}>
            <Enter index={1} style={styles.suggestHeaderRow}>
              <Icon as={Lightbulb} size="sm" color={Palette.amber700} weight="duotone" />
              <Text style={styles.suggestHeader}>Try asking</Text>
            </Enter>
            <View style={styles.suggestGroup}>
              {SUGGESTIONS.map((s, i) => (
                <Enter key={s.query} index={i + 2}>
                  <PressableScale
                    scaleTo={0.985}
                    style={[styles.suggestRow, i > 0 && styles.suggestRowBorder]}
                    onPress={() => send(s.query)}
                    accessibilityRole="button"
                    accessibilityLabel={s.title}
                  >
                    <Icon as={s.icon} size={24} color={s.color} weight="duotone" />
                    <Text style={styles.suggestText}>{s.title}</Text>
                    <Glyph name="chevron" size={14} color={Theme.textMuted} />
                  </PressableScale>
                </Enter>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        /* ── Messages List ── */
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          renderItem={({ item, index }) => {
            const isLatestAssistant =
              index === messages.length - 1 && item.role === 'assistant';
            return (
              <Enter index={0}>
                <ChatBubble
                  message={item}
                  activeKey={activeKey}
                  onToggleSign={toggleSign}
                />
                {isLatestAssistant &&
                  item.suggestedPrompts &&
                  item.suggestedPrompts.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipRow}
                    >
                      {item.suggestedPrompts.map((p) => (
                        <PressableScale
                          key={p}
                          scaleTo={0.95}
                          style={styles.chip}
                          onPress={() => send(p)}
                          accessibilityRole="button"
                        >
                          <Icon as={ChatCircleDots} size="sm" color={F.solid} weight="duotone" />
                          <Text style={styles.chipText}>{p}</Text>
                        </PressableScale>
                      ))}
                    </ScrollView>
                  )}
              </Enter>
            );
          }}
          ListFooterComponent={
            sending ? (
              <Enter index={0} style={styles.typing}>
                <Icon as={Sparkle} size={22} color={F.solid} weight="duotone" style={styles.typingAvatar} />
                <View style={styles.typingBubble} accessibilityLabel="Assistant is thinking">
                  <TypingDots color={F.solid} />
                </View>
              </Enter>
            ) : null
          }
        />
      )}

      {/* ── Composer Bar ── */}
      <View style={[styles.composerWrap, { paddingBottom: composerBottomPad }]}>
        {nearLimit && (
          <Text style={styles.counter}>
            {input.length}/{MAX_CHARS}
          </Text>
        )}
        <View style={styles.composerPill}>
          <TextInput
            accessibilityLabel="Message"
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about PSL signs or the app..."
            placeholderTextColor={Theme.textMuted}
            maxLength={MAX_CHARS}
            multiline
            textAlignVertical="center"
          />
          <PressableScale
            scaleTo={0.9}
            style={(!input.trim() || sending) ? styles.sendBtnDisabled : undefined}
            onPress={() => send()}
            disabled={!input.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendBtn}>
              <Icon as={ArrowUp} size="md" color={Theme.textWhite} weight="bold" />
            </LinearGradient>
          </PressableScale>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <PressableScale
          scaleTo={0.92}
          style={styles.backBtn}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Glyph name="back" size={18} color={Theme.textPrimary} weight={2} />
        </PressableScale>
        <View style={styles.headerTitleWrap}>
          <Icon as={Sparkle} size={26} color={F.solid} weight="duotone" />
          <View>
            <Text style={styles.headerTitle}>UrSignAI Assistant</Text>
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerSub}>PSL & App Helper</Text>
            </View>
          </View>
        </View>
        {messages.length > 0 ? (
          <TouchableOpacity onPress={confirmClear} hitSlop={10} style={styles.newChatBtn} accessibilityRole="button">
            <Text style={styles.newChatText}>New chat</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 64 }} />
        )}
      </View>

      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.background },
  container: { flex: 1, backgroundColor: Theme.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: Theme.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.border,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Theme.cardShadow,
  },
  headerTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Theme.accentMint },
  headerTitle: { color: Theme.textPrimary, fontSize: 16, fontWeight: '600' },
  headerSub: { color: Theme.textMuted, fontSize: 12 },
  newChatBtn: { width: 64, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  newChatText: { color: F.solid, fontSize: 14, fontWeight: '600' },

  empty: { flexGrow: 1, padding: 20, paddingTop: 24 },
  heroCard: { paddingBottom: 4 },
  heroEyebrow: { color: F.solid, fontSize: 13, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.6 },
  heroTitle: { color: Theme.textPrimary, fontSize: 28, lineHeight: 33, fontWeight: '700', letterSpacing: -0.6 },
  heroSubtitle: { color: Theme.textSecondary, fontSize: 15, marginTop: 8, lineHeight: 22 },
  capRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  capChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, marginRight: 8 },
  capChipText: { color: Theme.textSecondary, fontSize: 14, fontWeight: '600' },

  suggestSection: { marginTop: 28 },
  suggestHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, marginLeft: 2 },
  suggestHeader: { color: Theme.textSecondary, fontSize: 13, fontWeight: '600' },
  suggestGroup: {
    backgroundColor: Theme.surface,
    borderRadius: 22,
    overflow: 'hidden',
    ...Theme.cardShadow,
  },
  suggestRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12,
    minHeight: 60, backgroundColor: Theme.surface,
  },
  suggestRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Theme.border },
  suggestText: { flex: 1, color: Theme.textPrimary, fontSize: 15, fontWeight: '500', paddingRight: 10 },

  list: { padding: 14, paddingBottom: 10 },
  chipRow: { paddingLeft: 38, paddingRight: 10, paddingVertical: 6, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    backgroundColor: Theme.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.border,
  },
  chipText: { color: Theme.textPrimary, fontSize: 13, fontWeight: '500' },

  typing: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  typingAvatar: { marginRight: 8 },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.surface,
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...Theme.cardShadow,
  },

  composerWrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: Theme.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.border,
  },
  composerPill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Theme.surface,
    borderRadius: 26,
    ...Theme.cardShadow,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    color: Theme.textPrimary,
    fontSize: 15,
    maxHeight: 110,
    minHeight: 36,
    paddingTop: Platform.OS === 'ios' ? 8 : 6,
    paddingBottom: Platform.OS === 'ios' ? 8 : 6,
    marginRight: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  counter: { color: Theme.textMuted, fontSize: 11, textAlign: 'right', marginBottom: 4, marginRight: 10 },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.35 },
});
