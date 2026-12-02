import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feature, Theme } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Enter, Pop, haptic } from '../../components/ui/Motion';

const F = Feature.textToSign;
import { Glyph } from '../../components/ui/Glyph';
import { CheckCircle, HandWaving, TextAa, WarningCircle } from 'phosphor-react-native';
import { Icon } from '../../components/ui/Icon';
import { PressableScale } from '../../components/ui/PressableScale';

import SignPlaylist from '../../components/SignPlaylist';
import { convertTextToSign, TextToSignResult } from '../../services/textToSignApi';

export default function TextToSignScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TextToSignResult | null>(null);
  const [focused, setFocused] = useState(false);

  const onConvert = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      const r = await convertTextToSign(trimmed);
      setResult(r);
      if (r.clips.length) haptic.success();
      else haptic.warning();
    } catch (e: any) {
      haptic.error();
      setResult(null);
      setError(e?.message ?? 'Kuch ghalat ho gaya, dobara try karo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Text to Sign', headerShown: false }} />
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
      </View>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          <Enter index={0} style={styles.titleRow}>
            <Icon as={TextAa} size={40} color={F.solid} weight="duotone" />
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>Module 6</Text>
              <Text style={styles.title}>Text to Sign</Text>
            </View>
          </Enter>
          <Enter index={1}>
            <Text style={styles.hint}>
              English, Urdu ya Roman Urdu likho. Keyboard ke mic se bolkar bhi likh sakte ho.
            </Text>
          </Enter>

          <Enter index={2}>
          <Text style={styles.fieldLabel}>Your phrase</Text>
          <TextInput
            accessibilityLabel="Phrase to convert to signs"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[styles.input, focused && styles.inputFocused]}
            value={text}
            onChangeText={setText}
            placeholder="e.g. hello good morning teacher"
            placeholderTextColor={Theme.textMuted}
            multiline
            maxLength={300}
            textAlignVertical="top"
            returnKeyType="go"
            submitBehavior="blurAndSubmit"
            blurOnSubmit /* react-native-web only reads this; native prefers submitBehavior */
            onSubmitEditing={() => { if (text.trim() && !loading) onConvert(); }}
          />

          <PressableScale
            scaleTo={0.96}
            style={[styles.buttonOuter, (!text.trim() || loading) && styles.buttonDisabled]}
            onPress={onConvert}
            disabled={!text.trim() || loading}
            accessibilityRole="button"
            accessibilityLabel="Show signs"
          >
            <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Icon as={HandWaving} size="md" color="#FFFFFF" weight="duotone" />
                  <Text style={styles.buttonText}>Show Signs</Text>
                </>
              )}
            </LinearGradient>
          </PressableScale>
          </Enter>

          {!!error && (
            <Pop style={styles.errorBox}>
              <Icon as={WarningCircle} size="md" color={Theme.danger} weight="duotone" />
              <Text style={styles.errorText}>{error}</Text>
            </Pop>
          )}

          {result && (
            <Pop key={result.original_text}>
              {result.clips.length === 0 ? (
                <View style={styles.warnBox}>
                  <Icon as={WarningCircle} size="md" color={Theme.accentAmber} weight="duotone" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.warnTitle}>Koi sign match nahi hua</Text>
                    <Text style={styles.warnText}>
                      Ye words dictionary me nahi hain: {result.unmatched.join(', ') || '-'}
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.coverageRow}>
                    <Icon as={CheckCircle} size="md" color={F.solid} weight="fill" />
                    <Text style={styles.coverage}>
                      {Math.round(result.coverage * 100)}% words ke signs mil gaye
                    </Text>
                  </View>

                  {result.unmatched.length > 0 && (
                    <View style={styles.warnBox}>
                      <Icon as={WarningCircle} size="md" color={Theme.accentAmber} weight="duotone" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.warnTitle}>Ye words dictionary me nahi</Text>
                        <Text style={styles.warnText}>{result.unmatched.join(', ')}</Text>
                      </View>
                    </View>
                  )}

                  <SignPlaylist clips={result.clips} />
                </>
              )}
            </Pop>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.background },
  header: { paddingHorizontal: 20, paddingBottom: 4 },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Theme.cardShadow,
  },
  content: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  eyebrow: { color: F.solid, fontSize: 13, fontWeight: '700', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { color: Theme.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
  hint: { color: Theme.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 12, marginBottom: 20 },
  fieldLabel: { color: Theme.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    backgroundColor: Theme.surface,
    color: Theme.textPrimary,
    borderRadius: 16,
    padding: 16,
    minHeight: 120,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...Theme.cardShadow,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  inputFocused: { borderColor: F.solid },
  buttonOuter: { marginTop: 14 },
  button: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    minHeight: 54,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  errorBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Theme.dangerLight,
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
  },
  errorText: { flex: 1, color: Theme.danger, fontSize: 14 },
  coverageRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  coverage: { color: F.solid, fontSize: 14, fontWeight: '600' },
  warnBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Theme.warningLight,
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
  },
  warnTitle: { color: Theme.textPrimary, fontWeight: '600', marginBottom: 4 },
  warnText: { color: Theme.textSecondary },
});
