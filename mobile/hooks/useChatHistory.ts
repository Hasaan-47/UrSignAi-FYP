import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import type { ChatHistoryItem, ChatSign } from '../services/chatApi';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  signs?: ChatSign[];          // sign video cards attached to an assistant reply
  suggestedPrompts?: string[]; // follow-up chips shown below an assistant reply
  isError?: boolean;
  ts: number;
};

const MAX_SAVED = 60; // only keep the last 60 messages in AsyncStorage

/**
 * Persists chat history per user so two users on the same phone
 * never see each other's conversation.
 * v2 key clears pre-upgrade keyword-bot conversations cleanly.
 */
export function useChatHistory() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [ready, setReady] = useState(false);
  const keyRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id ?? 'guest';
      keyRef.current = `ursignai_chat_v2_${uid}`;
      try {
        const raw = await AsyncStorage.getItem(keyRef.current);
        if (alive && raw) setMessages(JSON.parse(raw));
      } catch {}
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const persist = useCallback((list: ChatMessage[]) => {
    if (!keyRef.current) return;
    AsyncStorage.setItem(
      keyRef.current,
      JSON.stringify(list.slice(-MAX_SAVED)),
    ).catch(() => {});
  }, []);

  const addMessage = useCallback(
    (msg: ChatMessage) => {
      setMessages((prev) => {
        const next = [...prev, msg];
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const clearHistory = useCallback(() => {
    setMessages([]);
    if (keyRef.current) AsyncStorage.removeItem(keyRef.current).catch(() => {});
  }, []);

  /**
   * Returns the last `n` messages in the backend ChatHistoryItem format.
   */
  const getRecentHistory = useCallback(
    (n = 6): ChatHistoryItem[] =>
      messages.slice(-n).map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        text: m.text,
      })),
    [messages],
  );

  return { messages, ready, addMessage, clearHistory, getRecentHistory };
}
