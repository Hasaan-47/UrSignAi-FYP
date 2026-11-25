import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import SignPlaylist from '../../components/SignPlaylist';
import { convertTextToSign, TextToSignResult } from '../../services/textToSignApi';

export default function TextToSignScreen() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TextToSignResult | null>(null);

  const onConvert = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Keyboard.dismiss();
    setLoading(true);
    setError(null);
    try {
      setResult(await convertTextToSign(trimmed));
    } catch (e: any) {
      setResult(null);
      setError(e?.message ?? 'Kuch ghalat ho gaya, dobara try karo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Text to Sign' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.hint}>
            English, Urdu ya Roman Urdu likho. Keyboard ke mic se bolkar bhi likh sakte ho.
          </Text>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="e.g. hello good morning teacher"
            placeholderTextColor="#6b7280"
            multiline
            maxLength={300}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[styles.button, (!text.trim() || loading) && styles.buttonDisabled]}
            onPress={onConvert}
            disabled={!text.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="hand-left" size={18} color="#fff" />
                <Text style={styles.buttonText}>Show Signs</Text>
              </>
            )}
          </TouchableOpacity>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {result && (
            <>
              {result.clips.length === 0 ? (
                <View style={styles.warnBox}>
                  <Text style={styles.warnTitle}>Koi sign match nahi hua</Text>
                  <Text style={styles.warnText}>
                    Ye words dictionary me nahi hain: {result.unmatched.join(', ') || '-'}
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.coverage}>
                    {Math.round(result.coverage * 100)}% words ke signs mil gaye
                  </Text>

                  {result.unmatched.length > 0 && (
                    <View style={styles.warnBox}>
                      <Text style={styles.warnTitle}>Ye words dictionary me nahi</Text>
                      <Text style={styles.warnText}>{result.unmatched.join(', ')}</Text>
                    </View>
                  )}

                  <SignPlaylist clips={result.clips} />
                </>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1220' },
  content: { padding: 16, paddingBottom: 40 },
  hint: { color: '#9ca3af', fontSize: 14, marginBottom: 12 },
  input: {
    backgroundColor: '#111827',
    color: '#fff',
    borderRadius: 14,
    padding: 14,
    minHeight: 96,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 12,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  errorBox: { backgroundColor: '#450a0a', borderRadius: 12, padding: 12, marginTop: 14 },
  errorText: { color: '#fca5a5' },
  coverage: { color: '#86efac', marginTop: 16, fontSize: 14, fontWeight: '600' },
  warnBox: { backgroundColor: '#422006', borderRadius: 12, padding: 12, marginTop: 12 },
  warnTitle: { color: '#fcd34d', fontWeight: '700', marginBottom: 4 },
  warnText: { color: '#fde68a' },
});