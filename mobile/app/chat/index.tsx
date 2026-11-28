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
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Theme } from '../../constants/theme';
import ChatBubble from '../../components/chat/ChatBubble';
import { useChatHistory, ChatMessage } from '../../hooks/useChatHistory';
import { sendChatMessage } from '../../services/chatApi';

const MAX_CHARS = 300; // matches backend guard limit

const CAPABILITIES = [
  { icon: 'hand-left-outline' as const, label: 'PSL Signs' },
  { icon: 'compass-outline' as const, label: 'App Guide' },
  { icon: 'people-outline' as const, label: 'Deaf Tips' },
  { icon: 'flame-outline' as const, label: 'Progress' },
];

const SUGGESTIONS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  query: string;
}[] = [
  {
    icon: 'compass-outline',
    title: 'How do I use the app?',
    query: 'How do I use the app?',
  },
  {
    icon: 'hand-left-outline',
    title: 'Show me the sign for water',
    query: 'Show me the sign for water',
  },
  {
    icon: 'people-outline',
    title: 'Tips for talking with Deaf people',
    query: 'How should I communicate with Deaf people?',
  },
  {
    icon: 'flame-outline',
    title: 'What is my current streak?',
    query: 'What is my current streak?',
  },
  {
    icon: 'school-outline',
    title: 'How do I start learning signs?',
    query: 'How do I start learning signs?',
  },
];

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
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
  const composerBottomPad = Platform.OS === 'android' && androidKbHeight > 0 ? 8 : navPad;

  const toggleSign = useCallback((key: string) => {
    setActiveKey((prev) => (prev === key ? null : key));
  }, []);

  const send = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || sending) return;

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
          <View style={styles.heroCard}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="sparkles" size={28} color={Theme.primary} />
            </View>
            <Text style={styles.heroTitle}>UrSignAI Assistant</Text>
            <Text style={styles.heroSubtitle}>
              Ask me about PSL signs, app features, Deaf communication tips, or your progress. English, Urdu, or Roman Urdu — all welcome!
            </Text>

            <View style={styles.capRow}>
              {CAPABILITIES.map((c) => (
                <View key={c.label} style={styles.capPill}>
                  <Ionicons name={c.icon} size={13} color={Theme.primary} />
                  <Text style={styles.capText}>{c.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.suggestSection}>
            <Text style={styles.suggestHeader}>TRY ASKING</Text>
            {SUGGESTIONS.map((s) => (
              <TouchableOpacity
                key={s.query}
                style={styles.suggestCard}
                activeOpacity={0.75}
                onPress={() => send(s.query)}
              >
                <View style={styles.suggestIconBox}>
                  <Ionicons name={s.icon} size={18} color={Theme.primary} />
                </View>
                <Text style={styles.suggestText}>{s.title}</Text>
                <Ionicons name="arrow-forward" size={16} color={Theme.textMuted} />
              </TouchableOpacity>
            ))}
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
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          renderItem={({ item, index }) => {
            const isLatestAssistant =
              index === messages.length - 1 && item.role === 'assistant';
            return (
              <View>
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
                        <TouchableOpacity
                          key={p}
                          style={styles.chip}
                          activeOpacity={0.75}
                          onPress={() => send(p)}
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={12}
                            color={Theme.primary}
                          />
                          <Text style={styles.chipText}>{p}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
              </View>
            );
          }}
          ListFooterComponent={
            sending ? (
              <View style={styles.typing}>
                <View style={styles.typingAvatar}>
                  <Ionicons name="sparkles" size={13} color={Theme.primary} />
                </View>
                <View style={styles.typingBubble}>
                  <ActivityIndicator size="small" color={Theme.primary} />
                  <Text style={styles.typingText}>Thinking...</Text>
                </View>
              </View>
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
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about PSL signs or the app..."
            placeholderTextColor={Theme.textMuted}
            maxLength={MAX_CHARS}
            multiline
            textAlignVertical="center"
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!input.trim() || sending) && styles.sendBtnDisabled,
            ]}
            onPress={() => send()}
            disabled={!input.trim() || sending}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-up" size={20} color={Theme.textWhite} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: Theme.surface },
          headerTintColor: Theme.textPrimary,
          headerShadowVisible: true,
          headerTitle: () => (
            <View style={styles.headerTitleWrap}>
              <View style={styles.onlineDot} />
              <View>
                <Text style={styles.headerTitle}>UrSignAI Assistant</Text>
                <Text style={styles.headerSub}>PSL & App Helper</Text>
              </View>
            </View>
          ),
          headerRight: () =>
            messages.length > 0 ? (
              <TouchableOpacity
                onPress={confirmClear}
                hitSlop={10}
                style={styles.newChatBtn}
              >
                <Ionicons name="create-outline" size={17} color={Theme.primary} />
                <Text style={styles.newChatText}>New</Text>
              </TouchableOpacity>
            ) : null,
        }}
      />

      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
          keyboardVerticalOffset={90}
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

  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  onlineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Theme.accentMint,
  },
  headerTitle: {
    color: Theme.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  headerSub: {
    color: Theme.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  newChatText: {
    color: Theme.primary,
    fontSize: 13,
    fontWeight: '600',
  },

  empty: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 20,
  },
  heroCard: {
    backgroundColor: Theme.surface,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.border,
    ...Theme.cardShadow,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    color: Theme.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  heroSubtitle: {
    color: Theme.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  capRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  capPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  capText: {
    color: Theme.primary,
    fontSize: 12,
    fontWeight: '600',
  },

  suggestSection: {
    marginTop: 20,
    gap: 8,
  },
  suggestHeader: {
    color: Theme.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: 4,
    marginBottom: 2,
  },
  suggestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    ...Theme.cardShadow,
  },
  suggestIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  suggestText: {
    flex: 1,
    color: Theme.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },

  list: { padding: 14, paddingBottom: 10 },
  chipRow: {
    paddingLeft: 36,
    paddingRight: 10,
    paddingVertical: 6,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Theme.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  chipText: {
    color: Theme.primary,
    fontSize: 13,
    fontWeight: '600',
  },

  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  typingAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  typingText: {
    color: Theme.textSecondary,
    fontSize: 13,
  },

  composerWrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: Theme.background,
    borderTopWidth: 1,
    borderTopColor: Theme.border,
  },
  composerPill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Theme.surface,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Theme.border,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    ...Theme.cardShadow,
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
  },
  counter: {
    color: Theme.accentAmber,
    fontSize: 11,
    textAlign: 'right',
    marginBottom: 4,
    marginRight: 10,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
