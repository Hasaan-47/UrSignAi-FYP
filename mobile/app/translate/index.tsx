import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import {
  ArrowClockwise, Camera, CameraRotate, CaretLeft, ChatText, Lightning, LightningSlash, Record, ShieldCheck, Sparkle, Stop,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Enter, PulseRing, haptic } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { PressableScale } from '@/components/ui/PressableScale';
import { Feature, Theme } from '@/constants/theme';
import { Stack, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing } from '../../constants/app-theme';
import WordChips from '../../components/translate/WordChips';
import { useSignSession } from '../../hooks/useSignSession';
import { translateClip } from '../../services/translateApi';
import { pickWebVideo } from '../../lib/webVideoPicker';

export default function TranslateScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [webChips, setWebChips] = useState<{ id: string; word: string; urdu: string; english: string; confidence: number; level: 'green' | 'amber' }[]>([]);
  const [webBusy, setWebBusy] = useState(false);
  const [webMsg, setWebMsg] = useState<string | null>(null);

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

  // Success haptic each time a new word is captured (not on removal / reset).
  const prevChipCount = useRef(0);
  useEffect(() => {
    if (chips.length > prevChipCount.current) haptic.success();
    prevChipCount.current = chips.length;
  }, [chips.length]);

  // ── Session controls ──────────────────────────────────────────────────────

  const handleStartSession = () => {
    if (!cameraRef.current) {
      Alert.alert('Camera not ready', 'Please wait a moment for the camera to initialise.');
      return;
    }
    haptic.record();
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

  // ── Web Sign-to-Voice Fallback ────────────────────────────────────────────
  if (Platform.OS === 'web') {
    const handleWebAddSign = async () => {
      if (webBusy) return;
      const picked = await pickWebVideo();
      if (!picked) return;
      setWebBusy(true);
      setWebMsg('Analyzing sign clip...');
      try {
        const res = await translateClip(picked.uri);
        if (res.status === 'ok' && res.word) {
          setWebChips((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${prev.length}`,
              word: res.word!,
              urdu: res.urdu ?? res.word!,
              english: res.english ?? res.word!,
              confidence: res.confidence,
              level: res.level ?? 'green',
            },
          ]);
          setWebMsg(`Detected: ${res.english ?? res.word} (${Math.round(res.confidence * 100)}%)`);
        } else {
          setWebMsg(res.message || 'Sign unclear — please try another clip.');
        }
      } catch (e: any) {
        setWebMsg(e?.message ?? 'Could not reach translation server.');
      } finally {
        setWebBusy(false);
      }
    };

    const goToWebSentence = () =>
      router.push({
        pathname: '/translate/sentence',
        params: {
          chips: JSON.stringify(webChips.map((c) => ({ word: c.word, urdu: c.urdu, english: c.english }))),
        },
      } as any);

    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Enter index={0} style={{ alignItems: 'center' }}>
          <Icon as={Camera} size={60} color={Feature.voice.solid} weight="duotone" style={{ marginBottom: 14 }} />
          <Text style={styles.permissionEyebrow}>Sign to Voice (Web)</Text>
          <Text style={styles.permissionTitle}>Translate PSL Clips to Speech</Text>
          <Text style={styles.permissionDesc}>
            Record or upload one or more short PSL sign clips to build a natural Urdu &amp; English spoken sentence.
          </Text>
        </Enter>

        {webMsg ? (
          <View style={[styles.privacyNoteBox, { marginBottom: 14 }]}>
            <Icon as={Sparkle} size="sm" color={Feature.voice.solid} weight="duotone" />
            <Text style={styles.privacyNoteText}>{webMsg}</Text>
          </View>
        ) : null}

        {webChips.length > 0 ? (
          <View style={{ alignSelf: 'stretch', marginBottom: 16 }}>
            <WordChips
              chips={webChips}
              onDeleteChip={(id: string) => setWebChips((prev) => prev.filter((c) => c.id !== id))}
              onClearAll={() => setWebChips([])}
            />
          </View>
        ) : null}

        <Enter index={2} style={{ alignSelf: 'stretch', alignItems: 'center', gap: 12 }}>
          <PressableScale
            scaleTo={0.96}
            style={{ alignSelf: 'stretch' }}
            disabled={webBusy}
            accessibilityRole="button"
            onPress={handleWebAddSign}
          >
            <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
              {webBusy ? (
                <ActivityIndicator color={Theme.textWhite} />
              ) : (
                <Text style={styles.primaryBtnText}>Record / Upload Sign Clip</Text>
              )}
            </LinearGradient>
          </PressableScale>

          {webChips.length > 0 ? (
            <PressableScale
              scaleTo={0.96}
              style={{ alignSelf: 'stretch' }}
              accessibilityRole="button"
              onPress={goToWebSentence}
            >
              <LinearGradient colors={[Feature.practice.from, Feature.practice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Build Urdu &amp; English Sentence ({webChips.length})</Text>
              </LinearGradient>
            </PressableScale>
          ) : null}

          <TouchableOpacity style={styles.linkBtn} onPress={() => router.back()} accessibilityRole="button">
            <Text style={styles.linkBtnText}>Go back</Text>
          </TouchableOpacity>
        </Enter>
      </View>
    );
  }

  // ── Permission Guard ──────────────────────────────────────────────────────
  if (!permission || !micPermission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Enter index={0} style={{ alignItems: 'center' }}>
          <Icon as={Camera} size={64} color={Feature.voice.solid} weight="duotone" style={{ marginBottom: 16 }} />
          <Text style={styles.permissionEyebrow}>Sign to Voice</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionDesc}>
            UrSignAI needs camera access to capture and translate your sign gestures in real time.
          </Text>
        </Enter>
        <Enter index={1} style={{ alignSelf: 'stretch' }}>
          <View style={styles.privacyNoteBox}>
            <Icon as={ShieldCheck} size="md" color={Feature.voice.solid} weight="duotone" />
            <Text style={styles.privacyNoteText}>
              Short clips are sent to the server only for translation, are not kept permanently, and are deleted from your phone after upload.
            </Text>
          </View>
        </Enter>
        <Enter index={2} style={{ alignSelf: 'stretch', alignItems: 'center' }}>
          <PressableScale
            scaleTo={0.96}
            style={{ alignSelf: 'stretch' }}
            accessibilityRole="button"
            accessibilityLabel="Grant camera and microphone permissions"
            onPress={async () => {
              await requestPermission();
              await requestMicPermission();
            }}
          >
            <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Grant Permissions</Text>
            </LinearGradient>
          </PressableScale>
          <TouchableOpacity style={styles.linkBtn} onPress={() => router.back()} accessibilityRole="button">
            <Text style={styles.linkBtnText}>Go back</Text>
          </TouchableOpacity>
        </Enter>
      </View>
    );
  }

  // ── Status text for camera overlay ───────────────────────────────────────

  const cameraStatusText = () => {
    if (isRunning) {
      if (lastFeedback) {
        return `${lastFeedback} (Slot ${slotIndex + 1} active)`;
      }
      if (slotIndex === 0) return 'Recording continuous slot 1...';
      if (consecutiveEmpty > 0) return `Slot ${slotIndex + 1} — pause detected (${consecutiveEmpty}/4)`;
      return `Recording slot ${slotIndex + 1}...`;
    }
    if (isFinishing) {
      if (pendingCount > 0) {
        return `AI is processing ${pendingCount} clip${pendingCount !== 1 ? 's' : ''}...`;
      }
      return chips.length > 0
        ? `Session complete — ${chips.length} sign${chips.length !== 1 ? 's' : ''} captured`
        : (lastFeedback ? `${lastFeedback} • Tap Start to retry` : 'Session ended — no signs detected');
    }
    return facing === 'front'
      ? 'Front camera active • Tap Start to begin'
      : 'Back camera active • Tap Start to begin';
  };

  const goToSentence = () =>
    router.push({
      pathname: '/translate/sentence',
      params: {
        chips: JSON.stringify(chips.map((c) => ({ word: c.word, urdu: c.urdu, english: c.english }))),
      },
    } as any);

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
          style={styles.glassButton}
          onPress={() => {
            if (isRunning) handleStopSession();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Icon as={CaretLeft} size="md" color={Theme.onCamera} weight="bold" />
        </TouchableOpacity>

        <View style={styles.floatingCenterInfo}>
          <Text style={styles.floatingTopTitle}>Sign to Voice</Text>
          <Text style={styles.floatingTopSub}>Module 5 · Continuous PSL</Text>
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

      {/* 3. Right-side Floating Camera Controls (Flip & Torch) */}
      <View style={[styles.floatingControlsRight, { top: insets.top + 70 }]}>
        <TouchableOpacity
          style={[styles.glassButton, isRunning && styles.glassButtonDisabled]}
          onPress={toggleFacing}
          disabled={isRunning}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Flip camera"
          accessibilityState={{ disabled: isRunning }}
        >
          <Icon as={CameraRotate} size="md" color={Theme.onCamera} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.glassButton,
            torchEnabled && styles.glassButtonActive,
            (facing === 'front' || isRunning) && styles.glassButtonDisabled,
          ]}
          onPress={() => setTorchEnabled((e) => !e)}
          disabled={facing === 'front' || isRunning}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={torchEnabled ? 'Turn torch off' : 'Turn torch on'}
          accessibilityState={{ selected: torchEnabled, disabled: facing === 'front' || isRunning }}
        >
          <Icon
            as={torchEnabled ? Lightning : LightningSlash}
            size="md"
            color={Theme.onCamera}
            weight={torchEnabled ? 'fill' : 'regular'}
          />
        </TouchableOpacity>
      </View>

      {/* 4. Full-Screen Wide Guide Brackets */}
      <View style={styles.fullScreenGuideOverlay} pointerEvents="none">
        <View style={styles.wideGuideBox}>
          <View style={[styles.cornerBracket, styles.bracketTL, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketTR, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketBL, isRunning && styles.bracketLive]} />
          <View style={[styles.cornerBracket, styles.bracketBR, isRunning && styles.bracketLive]} />

          <View style={[styles.centerTargetBadge, isRunning && styles.centerTargetBadgeLive]}>
            <View style={[styles.badgeDot, isRunning && { backgroundColor: Theme.danger }]} />
            <Text style={styles.centerTargetBadgeText}>
              {isRunning ? `Recording Slot ${slotIndex + 1}` : 'Continuous Sign Language Viewport'}
            </Text>
          </View>
        </View>
      </View>

      {/* 5. Bottom Floating Action & Word Chips Console */}
      <View style={[styles.floatingBottomConsole, { paddingBottom: insets.bottom + 12 }]}>
        {/* Status / Slot Banner */}
        <View style={[styles.statusBanner, isRunning && styles.statusBannerLive]}>
          <View style={[styles.statusDot, isRunning && styles.statusDotLive]} />
          <Text style={styles.statusBannerText} numberOfLines={2}>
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

        {/* Word Chips Strip */}
        {chips.length > 0 ? (
          <View style={styles.chipsWrap}>
            <WordChips chips={chips} onDeleteChip={deleteChip} onClearAll={handleClearAll} />
          </View>
        ) : isIdle ? (
          <View style={styles.helpHintPill}>
            <Icon as={Sparkle} size="sm" color={Theme.primarySoft} />
            <Text style={styles.helpHintText}>
              Perform signs continuously — detected words will appear as chips.
            </Text>
          </View>
        ) : null}

        {/* Action Buttons Row */}
        <View style={styles.actionRow}>
          {isIdle && (
            <>
              <PressableScale
                scaleTo={0.96}
                style={{ flex: 1 }}
                onPress={handleStartSession}
                accessibilityRole="button"
                accessibilityLabel="Start live session"
              >
                <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryActionBtn}>
                  <Icon as={Record} size="md" color={Theme.textWhite} weight="fill" />
                  <Text style={styles.actionBtnText}>Start Live Session</Text>
                </LinearGradient>
              </PressableScale>

              {chips.length > 0 && (
                <PressableScale
                  scaleTo={0.96}
                  style={[styles.glassBtnSecondary, { flex: 1 }]}
                  onPress={goToSentence}
                  accessibilityRole="button"
                  accessibilityLabel="Build sentence"
                >
                  <Icon as={ChatText} size="md" color={Theme.onCamera} />
                  <Text style={styles.actionBtnText}>Build Sentence</Text>
                </PressableScale>
              )}
            </>
          )}

          {isRunning && (
            <PressableScale
              scaleTo={0.96}
              style={[styles.stopActionBtn, { flex: 1 }]}
              onPress={handleStopSession}
              accessibilityRole="button"
              accessibilityLabel="Done signing"
            >
              <View style={styles.ctaIconWrap}>
                <PulseRing active={isRunning} size={30} color="#6EE7B7" />
                <Icon as={Stop} size="md" color={Theme.textWhite} weight="fill" />
              </View>
              <Text style={styles.actionBtnText}>Done Signing (Finish)</Text>
            </PressableScale>
          )}

          {isFinishing && (
            <>
              <PressableScale
                scaleTo={0.96}
                style={[styles.glassBtnSecondary, { flex: 1 }]}
                onPress={handleNewSession}
                accessibilityRole="button"
                accessibilityLabel="New session"
              >
                <Icon as={ArrowClockwise} size="md" color={Theme.onCamera} />
                <Text style={styles.actionBtnText}>New Session</Text>
              </PressableScale>

              {chips.length > 0 && (
                <PressableScale
                  scaleTo={0.96}
                  style={{ flex: 1.6 }}
                  onPress={goToSentence}
                  accessibilityRole="button"
                  accessibilityLabel={`Build sentence from ${chips.length} signs`}
                >
                  <LinearGradient colors={[Feature.voice.from, Feature.voice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.buildSentenceBtn}>
                    <Icon as={ChatText} size="md" color={Theme.textWhite} />
                    <Text style={styles.actionBtnText}>Build Sentence ({chips.length})</Text>
                  </LinearGradient>
                </PressableScale>
              )}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.camera },
  fullScreenContainer: { flex: 1, backgroundColor: Theme.camera },
  permissionWrap: {
    flex: 1,
    backgroundColor: Theme.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  permissionEyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: Feature.voice.solid,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 24,
    letterSpacing: -0.5,
    fontWeight: '700',
    color: Theme.textPrimary,
    marginBottom: 8,
  },
  permissionDesc: {
    fontSize: 15,
    color: Theme.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  privacyNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Theme.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.border,
    borderRadius: 18,
    padding: 14,
    gap: 12,
    marginBottom: 24,
    ...Theme.cardShadow,
  },
  privacyNoteText: { flex: 1, fontSize: 13, color: Theme.textSecondary, lineHeight: 19 },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  primaryBtnText: { color: Theme.textWhite, fontSize: 16, fontWeight: '600' },
  linkBtn: { marginTop: Spacing.md, minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.md },
  linkBtnText: { color: Theme.textSecondary, fontSize: 15, fontWeight: '600' },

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
    backgroundColor: 'rgba(11,17,32,0.55)',
  },
  glassButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.cameraGlass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassButtonActive: { backgroundColor: Feature.voice.solid, borderColor: Feature.voice.solid },
  glassButtonDisabled: { opacity: 0.4 },
  badgeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.accentMint },
  floatingCenterInfo: { flex: 1, alignItems: 'center', marginHorizontal: 12 },
  floatingTopTitle: { fontSize: 18, fontWeight: '700', color: Theme.onCamera, letterSpacing: -0.2 },
  floatingTopSub: { fontSize: 12, fontWeight: '500', color: Theme.onCameraMuted, marginTop: 1 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.danger,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: Radius.pill,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.textWhite },
  liveText: { color: Theme.textWhite, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  idleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
  },
  idleDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.accentMint },
  idleText: { color: Theme.onCamera, fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  floatingControlsRight: { position: 'absolute', right: 16, zIndex: 22, gap: 12 },

  /* Wide Guide Overlay */
  fullScreenGuideOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  wideGuideBox: { width: '88%', height: '60%', alignItems: 'center', justifyContent: 'center' },
  cornerBracket: { position: 'absolute', width: 34, height: 34, borderColor: 'rgba(255,255,255,0.85)' },
  bracketLive: { borderColor: Theme.danger },
  bracketTL: { top: 0, left: 0, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 14 },
  bracketTR: { top: 0, right: 0, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 14 },
  bracketBL: { bottom: 0, left: 0, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 14 },
  bracketBR: { bottom: 0, right: 0, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 14 },
  centerTargetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
  },
  centerTargetBadgeLive: { borderColor: Theme.danger },
  centerTargetBadgeText: { color: Theme.onCamera, fontSize: 12, fontWeight: '600' },

  /* Bottom Floating Console */
  floatingBottomConsole: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    backgroundColor: 'rgba(11,17,32,0.72)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.cameraGlassBorder,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.cameraGlass,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    minHeight: 36,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    marginBottom: 10,
    gap: 8,
  },
  statusBannerLive: { borderColor: Theme.danger },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.accentMint },
  statusDotLive: { backgroundColor: Theme.danger },
  statusBannerText: { flex: 1, color: Theme.onCamera, fontSize: 13, fontWeight: '500' },
  slotCountPill: {
    backgroundColor: Feature.voice.solid,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  slotCountText: { color: Theme.textWhite, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chipsWrap: { marginBottom: 10 },
  helpHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.cameraGlass,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    marginBottom: 10,
  },
  helpHintText: { flex: 1, color: Theme.onCameraMuted, fontSize: 13, lineHeight: 18 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ctaIconWrap: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  primaryActionBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  actionBtnText: { color: Theme.textWhite, fontSize: 15, fontWeight: '600' },
  stopActionBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: Theme.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  buildSentenceBtn: {
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  glassBtnSecondary: {
    height: 52,
    borderRadius: 16,
    backgroundColor: Theme.cameraGlass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
});
