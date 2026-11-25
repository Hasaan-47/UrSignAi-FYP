import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { AppColors, Radius, Spacing, FontSize } from '@/constants/app-theme';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    if (!email || !password || (isSignup && !fullName)) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        Alert.alert('Success', 'Account created! You can now log in.');
        setIsSignup(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
  setLoading(true);
  try {
    const redirectUrl = makeRedirectUri({
      scheme: 'ursignaimobile',
      path: 'auth/callback',
    });
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      },
    });

    if (error) throw error;
    if (!data.url) throw new Error('No OAuth URL returned');

    const result = await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectUrl
    );

    if (result.type === 'success') {
      // Extract tokens — handle both # and ? separators
      const resultUrl = result.url;
      const fragmentPart = resultUrl.includes('#')
        ? resultUrl.split('#')[1]
        : resultUrl.split('?')[1];

      if (!fragmentPart) throw new Error('No token fragment in redirect URL');

      const params: Record<string, string> = {};
      fragmentPart.split('&').forEach((pair) => {
        const [key, value] = pair.split('=');
        if (key && value) params[key] = decodeURIComponent(value);
      });

      const access_token = params['access_token'];
      const refresh_token = params['refresh_token'];

      if (access_token && refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });
        if (sessionError) throw sessionError;
      } else {
        throw new Error('Tokens missing from redirect URL');
      }
    } else if (result.type === 'cancel') {
      return;
    }
  } catch (err: any) {
    Alert.alert('Error', err.message);
  } finally {
    setLoading(false);
  }
};
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Top Logo / Brand Header */}
        <View style={styles.header}>
          <View style={styles.brandIconWrap}>
            <Ionicons name="hand-left" size={28} color={AppColors.primary} />
          </View>
          <Text style={styles.logo}>UrSignAI</Text>
          <Text style={styles.subtitle}>Pakistani Sign Language Platform</Text>
          <View style={styles.trustRow}>
            <Ionicons name="shield-checkmark-outline" size={14} color={AppColors.secondary} />
            <Text style={styles.trustText}>Private, accessible learning for everyone</Text>
          </View>
        </View>

        {/* Auth Card */}
        <View style={styles.card}>
          {/* Segmented Mode Switcher */}
          <View style={styles.segmentContainer}>
            <TouchableOpacity
              style={[styles.segmentBtn, !isSignup && styles.segmentBtnActive]}
              onPress={() => setIsSignup(false)}
              activeOpacity={0.8}>
              <Text style={[styles.segmentText, !isSignup && styles.segmentTextActive]}>
                Sign In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentBtn, isSignup && styles.segmentBtnActive]}
              onPress={() => setIsSignup(true)}
              activeOpacity={0.8}>
              <Text style={[styles.segmentText, isSignup && styles.segmentTextActive]}>
                Register
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.cardTitle}>
            {isSignup ? 'Create Your Account' : 'Welcome Back'}
          </Text>

          {isSignup && (
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={19} color={AppColors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor={AppColors.textMuted}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>
          )}

          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={19} color={AppColors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor={AppColors.textMuted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={19} color={AppColors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={AppColors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleEmailAuth}
            disabled={loading}
            activeOpacity={0.88}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isSignup ? 'Create Account' : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleAuth}
            disabled={loading}
            activeOpacity={0.88}>
            <Ionicons name="logo-google" size={18} color="#1F2937" style={{ marginRight: 8 }} />
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  brandIconWrap: {
    width: 60,
    height: 60,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  logo: {
    fontSize: FontSize.xxl,
    fontWeight: '900',
    color: AppColors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: AppColors.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  trustText: {
    fontSize: FontSize.xs,
    color: AppColors.textMuted,
    fontWeight: '600',
  },
  card: {
    backgroundColor: AppColors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: AppColors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: AppColors.background,
    borderRadius: Radius.pill,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  segmentBtnActive: {
    backgroundColor: AppColors.secondary,
  },
  segmentText: {
    color: AppColors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: AppColors.textPrimary,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: AppColors.textPrimary,
    marginBottom: Spacing.md,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: AppColors.border,
    marginBottom: 12,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: FontSize.base,
    color: AppColors.textPrimary,
  },
  primaryButton: {
    backgroundColor: AppColors.secondary,
    borderRadius: Radius.pill,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: AppColors.secondary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  primaryButtonText: {
    color: AppColors.background,
    fontSize: FontSize.base,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  dividerText: {
    color: AppColors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: '700',
    marginHorizontal: 12,
    letterSpacing: 0.5,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: '#1F2937',
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
});