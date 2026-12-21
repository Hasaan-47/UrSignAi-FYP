import React, { useRef, useState } from 'react';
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
import { supabase } from '@/lib/supabase';
import { AppColors, Spacing, FontSize } from '@/constants/app-theme';
import { Feature, Theme } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Enter, haptic } from '@/components/ui/Motion';

const F = Feature.voice;
import {
  Envelope, Eye, EyeSlash, GoogleLogo, HandWaving, LockKey, ShieldCheck, User,
} from 'phosphor-react-native';
import type { Icon as PhosphorIcon } from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleEmailAuth = async () => {
    if (!email || !password || (isSignup && !fullName)) {
      haptic.warning();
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
        haptic.success();
        Alert.alert('Success', 'Account created! You can now log in.');
        setIsSignup(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      haptic.error();
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
  setLoading(true);
  try {
    if (Platform.OS === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      return;
    }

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
    haptic.error();
    Alert.alert('Error', err.message);
  } finally {
    setLoading(false);
  }
};
  // Inset-aware padding so the brand header never sits under the notch / status bar
  // and the last button never sits under the home indicator.
  const safeTop = insets.top + 20;
  const safeBottom = insets.bottom + 20;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding">
      <LinearGradient
        pointerEvents="none"
        colors={[Theme.primaryLight, Theme.background]}
        style={styles.headerBand}
      />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: safeTop, paddingBottom: safeBottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}>
        {/* Brand Header */}
        <Enter index={0} style={styles.header}>
          <Icon as={HandWaving} size={56} color={F.solid} weight="duotone" style={styles.brandMark} />
          <Text style={styles.logo}>UrSignAI</Text>
          <Text style={styles.subtitle}>Pakistani Sign Language Platform</Text>
          <View style={styles.trustRow}>
            <Icon as={ShieldCheck} size="sm" color={F.solid} weight="duotone" />
            <Text style={styles.trustText}>Private, accessible learning for everyone</Text>
          </View>
        </Enter>

        {/* Auth Card */}
        <Enter index={1} style={styles.card}>
          {/* Segmented Mode Switcher */}
          <View style={styles.segmentContainer} accessibilityRole="tablist">
            <TouchableOpacity
              style={[styles.segmentBtn, !isSignup && styles.segmentBtnActive]}
              onPress={() => { haptic.tap(); setIsSignup(false); }}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: !isSignup }}>
              <Text style={[styles.segmentText, !isSignup && styles.segmentTextActive]}>
                Sign In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.segmentBtn, isSignup && styles.segmentBtnActive]}
              onPress={() => { haptic.tap(); setIsSignup(true); }}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSignup }}>
              <Text style={[styles.segmentText, isSignup && styles.segmentTextActive]}>
                Register
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.cardTitle}>
            {isSignup ? 'Create Your Account' : 'Welcome Back'}
          </Text>

          {isSignup && (
            <Field
              label="Full name"
              icon={User}
              placeholder="Full Name"
              value={fullName}
              onChangeText={setFullName}
              textContentType="name"
              autoComplete="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
          )}

          <Field
            label="Email"
            icon={Envelope}
            placeholder="Email Address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            ref={emailRef}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <Field
            label="Password"
            icon={LockKey}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            ref={passwordRef}
            secureTextEntry={!showPassword}
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleEmailAuth}
            autoComplete={isSignup ? 'new-password' : 'password'}
            trailing={
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                style={styles.eyeBtn}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                <Icon as={showPassword ? EyeSlash : Eye} size="md" color={Theme.textMuted} />
              </TouchableOpacity>
            }
          />

          <PressableScale
            scaleTo={0.97}
            style={styles.primaryButtonOuter}
            onPress={handleEmailAuth}
            disabled={loading}
            accessibilityRole="button">
            <LinearGradient colors={[F.from, F.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryButton}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {isSignup ? 'Create Account' : 'Sign In'}
                </Text>
              )}
            </LinearGradient>
          </PressableScale>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <PressableScale
            scaleTo={0.97}
            style={styles.googleButton}
            onPress={handleGoogleAuth}
            disabled={loading}
            accessibilityRole="button">
            <Icon as={GoogleLogo} size="md" color={Theme.textPrimary} weight="bold" />
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </PressableScale>
        </Enter>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Labelled input with a leading icon and a primary-colour focus border. */
function Field({
  label,
  icon,
  trailing,
  ...inputProps
}: React.ComponentProps<typeof TextInput> & { label: string; icon: PhosphorIcon; trailing?: React.ReactNode; ref?: React.Ref<TextInput> }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputBox, focused && styles.inputBoxFocused]}>
        <Icon as={icon} size="md" color={focused ? F.solid : Theme.textMuted} weight={focused ? 'duotone' : 'regular'} />
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          style={styles.input}
          placeholderTextColor={AppColors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
        />
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  headerBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20, maxWidth: 480, width: '100%', alignSelf: 'center' },
  header: { alignItems: 'center', marginBottom: Spacing.xl },
  brandMark: { marginBottom: 12 },
  logo: { fontSize: 32, lineHeight: 38, fontWeight: '700', color: AppColors.textPrimary, letterSpacing: -0.6 },
  subtitle: { fontSize: FontSize.sm, color: AppColors.textSecondary, marginTop: 4, fontWeight: '500' },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  trustText: { fontSize: 13, color: AppColors.textSecondary, fontWeight: '500' },
  card: {
    backgroundColor: AppColors.surface,
    borderRadius: 22,
    padding: Spacing.lg,
    ...Theme.raisedShadow,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: AppColors.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    marginBottom: Spacing.lg,
  },
  segmentBtn: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentBtnActive: { backgroundColor: AppColors.surface, ...Theme.cardShadow },
  segmentText: { color: AppColors.textSecondary, fontSize: FontSize.sm, fontWeight: '500' },
  segmentTextActive: { color: F.solid, fontWeight: '700' },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: AppColors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: Spacing.md,
  },
  inputWrapper: { marginBottom: 14 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: AppColors.textPrimary, marginBottom: 6 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    backgroundColor: Theme.surfaceAlt,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputBoxFocused: { borderColor: F.solid, backgroundColor: AppColors.surface },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    fontSize: FontSize.base,
    color: AppColors.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  eyeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  primaryButtonOuter: { marginTop: 8 },
  primaryButton: {
    borderRadius: 16,
    minHeight: 54,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: FontSize.base, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: AppColors.border },
  dividerText: { color: AppColors.textMuted, fontSize: 13, fontWeight: '500', marginHorizontal: 12 },
  googleButton: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: AppColors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.borderStrong,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: { color: AppColors.textPrimary, fontSize: FontSize.base, fontWeight: '600' },
});
