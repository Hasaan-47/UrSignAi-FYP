import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/theme';
import type { ChatMessage } from '../../hooks/useChatHistory';
import { SignTile, SignPlayer } from './SignVideoCard';

type Props = {
  message: ChatMessage;
  activeKey: string | null; // "<messageId>:<signId>" currently playing
  onToggleSign: (key: string) => void;
};

const URDU = /[\u0600-\u06FF]/;

/** Renders **bold** markdown segments cleanly inside React Native Text. */
function FormattedText({
  text,
  style,
}: {
  text: string;
  style: any;
}) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={style}>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <Text key={i} style={{ fontWeight: '700' }}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return part;
      })}
    </Text>
  );
}

export default function ChatBubble({ message, activeKey, onToggleSign }: Props) {
  const isUser = message.role === 'user';
  const rtl = URDU.test(message.text);
  const signs = message.signs ?? [];
  const activeSign = signs.find((s) => activeKey === `${message.id}:${s.sign_id}`);

  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowBot]}>
      {!isUser && (
        <View style={styles.avatar}>
          <Ionicons name="sparkles" size={14} color={Theme.primary} />
        </View>
      )}

      <View
        style={[
          styles.bubble,
          isUser ? styles.bubbleUser : styles.bubbleBot,
          message.isError && styles.bubbleError,
        ]}
      >
        <FormattedText
          text={message.text}
          style={[
            styles.text,
            isUser ? styles.textUser : styles.textBot,
            { textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' },
            message.isError && styles.textError,
          ]}
        />

        {!isUser && signs.length > 0 && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 10 }}
            >
              {signs.map((s) => {
                const key = `${message.id}:${s.sign_id}`;
                return (
                  <SignTile
                    key={key}
                    sign={s}
                    active={activeKey === key}
                    onPress={() => onToggleSign(key)}
                  />
                );
              })}
            </ScrollView>
            {activeSign?.video_url ? <SignPlayer sign={activeSign} /> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  rowUser: { justifyContent: 'flex-end' },
  rowBot: { justifyContent: 'flex-start' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '84%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  bubbleUser: {
    backgroundColor: Theme.primary,
    borderBottomRightRadius: 4,
    ...Theme.cardShadow,
  },
  bubbleBot: {
    backgroundColor: Theme.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Theme.border,
    ...Theme.cardShadow,
  },
  bubbleError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  text: { fontSize: 15, lineHeight: 22 },
  textUser: { color: Theme.textWhite },
  textBot: { color: Theme.textPrimary },
  textError: { color: '#B91C1C' },
});
