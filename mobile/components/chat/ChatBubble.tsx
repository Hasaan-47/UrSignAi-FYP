import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Feature, Theme } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import type { ChatMessage } from '../../hooks/useChatHistory';
import { SignTile, SignPlayer } from './SignVideoCard';
import { Sparkle, WarningCircle } from 'phosphor-react-native';
import { Icon } from '../ui/Icon';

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
        <Icon
          as={message.isError ? WarningCircle : Sparkle}
          size={22}
          color={message.isError ? Theme.danger : Feature.assistant.solid}
          weight="duotone"
          style={styles.avatar}
        />
      )}

      <BubbleShell isUser={isUser} isError={!!message.isError}>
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
      </BubbleShell>
    </View>
  );
}

/** User bubbles use the assistant gradient; bot bubbles are white cards. */
function BubbleShell({ isUser, isError, children }: { isUser: boolean; isError: boolean; children: React.ReactNode }) {
  if (isUser) {
    return (
      <LinearGradient
        colors={[Feature.assistant.from, Feature.assistant.to]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.bubble, styles.bubbleUser]}
      >
        {children}
      </LinearGradient>
    );
  }
  return <View style={[styles.bubble, styles.bubbleBot, isError && styles.bubbleError]}>{children}</View>;
}

const styles = StyleSheet.create({
  row: {
    marginVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  rowUser: { justifyContent: 'flex-end' },
  rowBot: { justifyContent: 'flex-start' },
  avatar: { marginRight: 8, marginBottom: 4 },
  bubble: {
    maxWidth: '84%',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  bubbleUser: {
    borderBottomRightRadius: 6,
  },
  bubbleBot: {
    backgroundColor: Theme.surface,
    borderBottomLeftRadius: 6,
    ...Theme.cardShadow,
  },
  bubbleError: {
    backgroundColor: Theme.dangerLight,
  },
  text: { fontSize: 15, lineHeight: 22 },
  textUser: { color: Theme.textWhite },
  textBot: { color: Theme.textPrimary },
  textError: { color: Theme.danger },
});
