import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColors, FontSize, Radius, Spacing, Shadow } from '../../constants/app-theme';
import WordChips from '../../components/translate/WordChips';
import { useSignSession } from '../../hooks/useSignSession';

const MINT_BORDER = '#BFE8D4';

export default function TranslateScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [torchEnabled, setTorchEnabled] = useState(false);

  // ── Camera ref passed into the session hook ──────────────────────────────
  const cameraRef = useRef<CameraView>(null);

  // ── LIVE pulsing animation ────────────────────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  const startPulse = () => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.current.start();
  };

  const stopPulse = () => {
    pulseLoop.current?.stop();
    pulseAnim.setValue(1);
  };

  // ── Session hook ──────────────────────────────────────────────────────────
  const {
    sessionState,
    chips,
    slotIndex,
    consecutiveEmpty,
    pendingCount,
    lastFeedback,
    startSession,
    stopSession,
    deleteChip,
    clearAll,
    reset,
  } = useSignSession();

  const isRunning = sessionState === 'running';
  const isFinishing = sessionState === 'finishing';
  const isIdle = sessionState === 'idle';

  useEffect(() => {
    if (!isRunning) stopPulse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  // ── Session controls ──────────────────────────────────────────────────────

  const handleStartSession = () => {
    if (!cameraRef.current) {
      Alert.alert('Camera not ready', 'Please wait a moment for the camera to initialise.');
      return;
    }
    startPulse();
    startSession(cameraRef);
  };

  const handleStopSession = () => {
    stopPulse();
    stopSession();
  };

  const handleClearAll = () => {
    clearAll();
  };

  const handleNewSession = () => {
    stopPulse();
    reset();
  };

  // ── Camera flip & Torch ───────────────────────────────────────────────────

  const toggleFacing = () => {
    if (isRunning) return; // don't flip mid-session
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  // ── Permission Guard ──────────────────────────────────────────────────────
  if (!permission || !micPermission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.permissionIcon}>
          <Ionicons name="chatbubbles" size={44} color={AppColors.primary} />
        </View>
        <Text style={styles.permissionTitle}>Camera Access Needed</Text>
        <Text style={styles.permissionDesc}>
          UrSignAI needs camera access to capture and translate your sign gestures in real time.
          Short clips are sent to the server only for translation, are not kept permanently, and are deleted from your phone after upload.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.88}
          onPress={async () => {
            await requestPermission();
            await requestMicPermission();
          }}
        >
          <Text style={styles.primaryBtnText}>Grant Permissions</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkBtn} onPress={() => router.back()}>
          <Text style={styles.linkBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Status text for camera overlay ───────────────────────────────────────

  const cameraStatusText = () => {
    if (isRunning) {
      if (lastFeedback) {
        return `${lastFeedback} (Slot ${slotIndex + 1} active)`;
      }
      if (slotIndex === 0) return '● Recording continuous slot 1...';
      if (consecutiveEmpty > 0) return `⏸ Slot ${slotIndex + 1} — pause detected (${consecutiveEmpty}/4)`;
      return `● Recording slot ${slotIndex + 1}...`;
    }
    if (isFinishing) {
      if (pendingCount > 0) {
        return `AI is processing ${pendingCount} clip${pendingCount !== 1 ? 's' : ''}...`;
      }
      return chips.length > 0
        ? `✓ Session complete — ${chips.length} sign${chips.length !== 1 ? 's' : ''} captured`
        : (lastFeedback ? `${lastFeedback} • Tap Start to retry` : '✓ Session ended — no signs detected');
    }
    return facing === 'front'
      ? 'Front Camera Active • Tap START SESSION'
      : 'Back Camera Active • Tap START SESSION';
  };

  // ── Main Full-Screen Render ───────────────────────────────────────────────

  return (
    <View style={styles.fullScreenContainer}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* 1. True Full-Screen Edge-to-Edge Camera View */}
      {isFocused && (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFillObject}
          facing={facing}
          mode="video"
          videoQuality="720p"
          mute
          enableTorch={torchEnabled && facing === 'back'}
        />
      )}

      {/* 2. Top Floating Glass Header Bar */}
      <View style={[styles.floatingTopBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.glassCircleBtn}
          onPress={() => {
            if (isRunning) handleStopSession();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.floatingCenterInfo}>
          <Text style={styles.floatingTopTitle}>Sign to Voice</Text>
          <Text style={styles.floatingTopSub}>Module 5 • Continuous PSL</Text>
        </View>

        {/* LIVE badge (visible only while running) */}
        {isRunning ? (
          <View style={styles.liveBadge}>
            <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        ) : (
          <View style={styles.idleBadge}>
            <View style={styles.idleDot} />
            <Text style={styles.idleText}>{isFinishing ? 'AI' : 'READY'}</Text>
          </View>
        )}
      </View>

      {/* 3. Top-Right Floating Camera Controls (Flip & Flash) */}
      <View style={[styles.floatingControlsRight, { top: insets.top + 62 }]}>
        <TouchableOpacity
          style={[styles.glassCircleBtn, isRunning && { opacity: 0.4 }]}
          onPress={toggleFacing}
          disabled={isRunning}
          activeOpacity={0.8}
        >
          <Ionicons name="camera-reverse" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.glassCircleBtn,
            torchEnabled && styles.glassCircleBtnActive,
            facing === 'front' && styles.glassCircleBtnDisabled,
          ]}
          onPress={() => setTorchEnabled((e) => !e)}
          disabled={facing === 'front' || isRunning}
          activeOpacity={0.8}
        >
          <Ionicons
            name={torchEnabled ? 'flash' : 'flash-outline'}
            size={20}
            color={facing === 'front' ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      {/* 4. Full-Screen Wide Guide Brackets (92% W x 66% H) */}
      <View style={styles.fullScreenGuideOverlay} pointerEvents="none">
        <View style={styles.wideGuideBox}>
          <View style={[styles.cornerBracket, styles.bracketTL, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketTR, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketBL, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketBR, isRunning && styles.bracketLive]} />

          <View style={[styles.centerTargetBadge, isRunning && styles.centerTargetBadgeLive]}>
            <Ionicons name="chatbubbles" size={14} color={isRunning ? '#EF4444' : '#00F29D'} />
            <Text style={[styles.centerTargetBadgeText, isRunning && { color: '#EF4444' }]}>
              {isRunning
                ? `Recording Slot ${slotIndex + 1}`
                : 'Continuous Sign Language Viewport'}
            </Text>
          </View>
        </View>
      </View>

      {/* 5. Bottom Floating Action & Word Chips Console */}
      <View style={[styles.floatingBottomConsole, { paddingBottom: insets.bottom + 12 }]}>
        {/* Status / Slot Banner */}
        <View style={[styles.statusBanner, isRunning && styles.statusBannerLive]}>
          <View style={[styles.statusDot, isRunning && styles.statusDotLive]} />
          <Text style={styles.statusBannerText} numberOfLines={1}>
            {cameraStatusText()}
          </Text>
          {!isIdle && (
            <View style={styles.slotCountPill}>
              <Text style={styles.slotCountText}>
                {chips.length} sign{chips.length !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>

        {/* Word Chips Strip (Floating horizontally over camera) */}
        {chips.length > 0 ? (
          <View style={styles.chipsWrap}>
            <WordChips chips={chips} onDeleteChip={deleteChip} onClearAll={handleClearAll} />
          </View>
        ) : isIdle ? (
          <View style={styles.helpHintPill}>
            <Ionicons name="sparkles" size={13} color="#00F29D" />
            <Text style={styles.helpHintText}>
              Perform signs continuously — detected words will appear as chips!
            </Text>
          </View>
        ) : null}

        {/* Action Buttons Row */}
        <View style={styles.actionRow}>
          {isIdle && (
            <>
              <TouchableOpacity
                style={[styles.primaryActionBtn, { flex: 1 }]}
                onPress={handleStartSession}
                activeOpacity={0.88}
              >
                <Ionicons name="radio-button-on" size={20} color="#FFFFFF" />
                <Text style={styles.primaryActionBtnText}>Start Live Session</Text>
              </TouchableOpacity>

              {chips.length > 0 && (
                <TouchableOpacity
                  style={[styles.buildSentenceBtn, { flex: 1 }]}
                  onPress={() =>
                    router.push({
                      pathname: '/translate/sentence',
                      params: {
                        chips: JSON.stringify(
                          chips.map((c) => ({ word: c.word, urdu: c.urdu, english: c.english }))
                        ),
                      },
                    } as any)
                  }
                  activeOpacity={0.88}
                >
                  <Ionicons name="volume-medium" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryActionBtnText}>Build Sentence</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {isRunning && (
            <TouchableOpacity
              style={[styles.stopActionBtn, { flex: 1 }]}
              onPress={handleStopSession}
              activeOpacity={0.88}
            >
              <Ionicons name="stop-circle" size={22} color="#FFFFFF" />
              <Text style={styles.stopActionBtnText}>Done Signing (Finish)</Text>
            </TouchableOpacity>
          )}

          {isFinishing && (
            <>
              <TouchableOpacity
                style={[styles.glassBtnSecondary, { flex: 1 }]}
                onPress={handleNewSession}
                activeOpacity={0.88}
              >
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.glassBtnSecondaryText}>New Session</Text>
              </TouchableOpacity>

              {chips.length > 0 && (
                <TouchableOpacity
                  style={[styles.buildSentenceBtn, { flex: 2 }]}
                  onPress={() =>
                    router.push({
                      pathname: '/translate/sentence',
                      params: {
                        chips: JSON.stringify(
                          chips.map((c) => ({ word: c.word, urdu: c.urdu, english: c.english }))
                        ),
                      },
                    } as any)
                  }
                  activeOpacity={0.88}
                >
                  <Ionicons name="volume-medium" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryActionBtnText}>Build Sentence ({chips.length})</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  permissionWrap: {
    flex: 1,
    backgroundColor: AppColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  permissionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: AppColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  permissionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: AppColors.textPrimary,
    marginBottom: Spacing.sm,
  },
  permissionDesc: {
    fontSize: FontSize.sm,
    color: AppColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },
  primaryBtn: {
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: AppColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
    alignSelf: 'stretch',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: FontSize.sm, fontWeight: '800' },
  linkBtn: { marginTop: Spacing.md, padding: Spacing.sm },
  linkBtnText: { color: AppColors.textSecondary, fontSize: FontSize.sm, fontWeight: '700' },

  /* Top Floating Glass Header */
  floatingTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  glassCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassCircleBtnActive: {
    backgroundColor: 'rgba(0, 242, 157, 0.3)',
    borderColor: '#00F29D',
  },
  glassCircleBtnDisabled: {
    opacity: 0.4,
  },
  floatingCenterInfo: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 12,
  },
  floatingTopTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  floatingTopSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00F29D',
    letterSpacing: 0.5,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(69, 10, 10, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: '#EF4444',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  liveText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  idleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  idleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00F29D',
  },
  idleText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  floatingControlsRight: {
    position: 'absolute',
    right: 16,
    zIndex: 22,
    gap: 12,
  },

  /* Wide Guide Overlay */
  fullScreenGuideOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wideGuideBox: {
    width: '92%',
    height: '66%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerBracket: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderColor: '#00F29D',
  },
  bracketLive: {
    borderColor: '#EF4444',
  },
  bracketTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  bracketTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  bracketBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  bracketBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  centerTargetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 157, 0.4)',
  },
  centerTargetBadgeLive: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  centerTargetBadgeText: {
    color: '#00F29D',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Bottom Floating Console */
  floatingBottomConsole: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    marginBottom: 8,
    gap: 8,
  },
  statusBannerLive: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00F29D',
  },
  statusDotLive: {
    backgroundColor: '#EF4444',
  },
  statusBannerText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  slotCountPill: {
    backgroundColor: 'rgba(0, 242, 157, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  slotCountText: {
    color: '#00F29D',
    fontSize: 11,
    fontWeight: '800',
  },
  chipsWrap: {
    marginBottom: 8,
  },
  helpHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 157, 0.25)',
    marginBottom: 8,
  },
  helpHintText: {
    flex: 1,
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryActionBtn: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: AppColors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    ...Shadow,
  },
  primaryActionBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  stopActionBtn: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  stopActionBtnText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  buildSentenceBtn: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: '#0D9488', // Teal accent
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    ...Shadow,
  },
  glassBtnSecondary: {
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  glassBtnSecondaryText: {
    color: '#FFFFFF',
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
});
