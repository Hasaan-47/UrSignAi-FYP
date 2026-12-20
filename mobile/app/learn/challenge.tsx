import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { CameraType, CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowClockwise, ArrowLeft, ArrowRight, Camera, CameraRotate, CheckCircle, HandPalm, Lightbulb, Lightning,
  LightningSlash, PlayCircle, VideoCamera, Warning, XCircle,
} from 'phosphor-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feature, Palette, Theme } from '@/constants/theme';
import { Enter, Pop, PulseRing, haptic } from '@/components/ui/Motion';
import { Glyph } from '@/components/ui/Glyph';
import { Icon, IconTile } from '@/components/ui/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import FeedbackBadge from '../../components/FeedbackBadge';
import MasteryPill from '../../components/MasteryPill';
import { predictSignFromVideo, PredictionResult } from '../../services/predictApi';
import { pickWebVideo } from '../../lib/webVideoPicker';
import { logAttempt, formatWord, AttemptResponse } from '../../services/learningApi';

const RECORDING_DURATION_MS = 2500;

type Phase = 'idle' | 'recording' | 'analyzing' | 'result';
type Step = 'watch' | 'camera';

export default function ChallengeScreen() {
  const { signId, word, videoUrl } = useLocalSearchParams<{
    signId: string;
    word: string;
    videoUrl: string;
    levelId?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const cameraRef = useRef<CameraView>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 2-Step Flow: 'watch' first, then 'camera'
  const [step, setStep] = useState<Step>('watch');
  const [phase, setPhase] = useState<Phase>('idle');
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [attempt, setAttempt] = useState<AttemptResponse | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Camera settings
  const [facing, setFacing] = useState<CameraType>('front');
  const [torchEnabled, setTorchEnabled] = useState(false);

  const toggleFacing = () => {
    setFacing((current) => (current === 'front' ? 'back' : 'front'));
  };

  // Reference video (looped, muted)
  const player = useVideoPlayer(videoUrl ?? '', (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  useEffect(() => {
    return () => {
      if (stopTimer.current) clearTimeout(stopTimer.current);
    };
  }, []);

  const targetLabel = formatWord(word);

  const reset = () => {
    setPrediction(null);
    setAttempt(null);
    setSaveError(null);
    setPhase('idle');
  };

  const switchToCamera = () => {
    try {
      player.pause();
    } catch {}
    reset();
    setStep('camera');
  };

  const switchToWatch = () => {
    try {
      player.play();
    } catch {}
    reset();
    setStep('watch');
  };

  const handleRecord = async () => {
    if (!cameraRef.current || phase !== 'idle') return;

    try {
      haptic.record();
      setPhase('recording');
      const recordPromise = cameraRef.current.recordAsync({
        maxDuration: Math.ceil(RECORDING_DURATION_MS / 1000),
      });

      stopTimer.current = setTimeout(() => {
        cameraRef.current?.stopRecording();
      }, RECORDING_DURATION_MS);

      const video = await recordPromise;
      if (!video?.uri) throw new Error('Recording failed. No video was captured.');

      setPhase('analyzing');

      // 1) Model se prediction
      const result = await predictSignFromVideo(video.uri);
      setPrediction(result);

      // 2) Attempt backend mein save (sahi/ghalat, XP, mastery server decide karta hai)
      try {
        const saved = await logAttempt(signId, result.predicted_word, result.confidence);
        setAttempt(saved);
        if (saved.is_correct) haptic.success();
        else haptic.warning();
      } catch (e: any) {
        setSaveError(e?.message ?? 'Could not save this attempt.');
      }

      setPhase('result');
    } catch (e: any) {
      setPhase('idle');
      Alert.alert('Something went wrong', e?.message ?? 'Could not process your recording. Please try again.');
    }
  };

  // ----- Permission screen (native only) -----
  if (Platform.OS !== 'web' && (!permission || !micPermission)) {
    return <View style={styles.container} />;
  }

  if (Platform.OS !== 'web' && (!permission?.granted || !micPermission?.granted)) {
    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Icon as={Camera} size={64} color={Feature.learn.solid} weight="duotone" style={{ marginBottom: 20 }} />
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionDesc}>
          We need your camera to check your sign. Clips are sent securely to our server, processed in
          memory, and never stored. Audio is muted and never used.
        </Text>
        <PressableScale
          scaleTo={0.97}
          style={[styles.primaryBtn, { alignSelf: 'stretch' }]}
          onPress={async () => {
            await requestPermission();
            await requestMicPermission();
          }}
          accessibilityRole="button"
        >
          <Text style={styles.primaryBtnText}>Grant permissions</Text>
        </PressableScale>
        <Pressable style={styles.linkBtn} onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.linkBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const busy = phase === 'recording' || phase === 'analyzing';

  const handleWebRecord = async () => {
    if (phase !== 'idle') return;
    const picked = await pickWebVideo();
    if (!picked) return;
    try {
      setPhase('analyzing');
      const result = await predictSignFromVideo(picked.uri);
      setPrediction(result);
      try {
        const saved = await logAttempt(signId, result.predicted_word, result.confidence);
        setAttempt(saved);
      } catch (e: any) {
        setSaveError(e?.message ?? 'Could not save this attempt.');
      }
      setPhase('result');
    } catch (e: any) {
      setPhase('idle');
      const msg = e?.message ?? 'Could not process your video. Please try again.';
      if (typeof window !== 'undefined') window.alert(msg);
    }
  };

  // =========================================================================
  // STEP 2: FULL-SCREEN CAMERA VIEW (WEB UPLOAD FALLBACK)
  // =========================================================================
  if (step === 'camera' && phase !== 'result' && Platform.OS === 'web') {
    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Icon as={Camera} size={64} color={Feature.learn.solid} weight="duotone" style={{ marginBottom: 16 }} />
        <Text style={styles.permissionTitle}>Perform: {targetLabel}</Text>
        <Text style={styles.permissionDesc}>
          Record a 2–3 second video clip of "{targetLabel}" on your phone or upload a clip to verify mastery.
        </Text>
        <PressableScale
          scaleTo={0.97}
          style={[styles.primaryBtn, { alignSelf: 'stretch' }]}
          disabled={busy}
          onPress={handleWebRecord}
          accessibilityRole="button"
        >
          {busy ? (
            <ActivityIndicator color={Theme.textWhite} />
          ) : (
            <Text style={styles.primaryBtnText}>Record / Upload Sign Video</Text>
          )}
        </PressableScale>
        <Pressable style={styles.linkBtn} onPress={switchToWatch} disabled={busy} accessibilityRole="button">
          <Text style={styles.linkBtnText}>Watch reference video again</Text>
        </Pressable>
      </View>
    );
  }

  // =========================================================================
  // STEP 2: FULL-SCREEN CAMERA VIEW
  // =========================================================================
  if (step === 'camera' && phase !== 'result') {
    return (
      <View style={styles.fullScreenContainer}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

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

        {/* Top bar */}
        <View style={[styles.floatingTopBar, { paddingTop: insets.top + 8 }]}>
          <PressableScale
            scaleTo={0.92}
            style={styles.glassCircleBtn}
            onPress={switchToWatch}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Back to reference video"
          >
            <Glyph name="back" size={20} color={Theme.onCamera} weight={2} />
          </PressableScale>

          <View style={styles.floatingCenterInfo}>
            <Text style={styles.floatingSubTitle}>Target sign</Text>
            <Text style={styles.floatingTargetWord} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {targetLabel}
            </Text>
          </View>

          <View style={styles.floatingStatusPill}>
            <View style={[styles.floatingDot, phase === 'recording' && styles.floatingDotRecording]} />
            <Text style={styles.floatingStatusText}>
              {phase === 'recording' ? 'Rec' : phase === 'analyzing' ? 'Checking' : 'Ready'}
            </Text>
          </View>
        </View>

        {/* Camera controls */}
        <View style={[styles.floatingControlsRight, { top: insets.top + 72 }]}>
          <PressableScale
            scaleTo={0.92}
            style={styles.glassCircleBtn}
            onPress={toggleFacing}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Flip camera"
          >
            <Icon as={CameraRotate} size="md" color={Theme.onCamera} />
          </PressableScale>

          <PressableScale
            scaleTo={0.92}
            style={[styles.glassCircleBtn, torchEnabled && styles.glassBtnActive, facing === 'front' && styles.glassBtnDisabled]}
            onPress={() => setTorchEnabled((e) => !e)}
            disabled={facing === 'front' || busy}
            accessibilityRole="switch"
            accessibilityLabel="Torch"
            accessibilityState={{ checked: torchEnabled, disabled: facing === 'front' || busy }}
          >
            <Icon
              as={torchEnabled ? Lightning : LightningSlash}
              size="md"
              color={torchEnabled ? Theme.textPrimary : Theme.onCamera}
              weight={torchEnabled ? 'fill' : 'regular'}
            />
          </PressableScale>
        </View>

        {/* Guide frame */}
        <View style={styles.fullScreenGuideOverlay} pointerEvents="none">
          <View style={styles.wideGuideBox}>
            <View style={[styles.cornerBracket, styles.bracketTL]} />
            <View style={[styles.cornerBracket, styles.bracketTR]} />
            <View style={[styles.cornerBracket, styles.bracketBL]} />
            <View style={[styles.cornerBracket, styles.bracketBR]} />

            <View style={styles.centerTargetBadge}>
              <Icon as={HandPalm} size="sm" color={Theme.onCamera} />
              <Text style={styles.centerTargetBadgeText}>
                {phase === 'recording' ? 'Recording' : `Sign “${targetLabel}” here`}
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom controls */}
        <View style={[styles.floatingBottomSection, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.floatingHintText}>
            {phase === 'recording'
              ? 'Recording for 2.5 seconds — keep signing'
              : phase === 'analyzing'
              ? `Checking your “${targetLabel}”…`
              : `Frame your hands, then tap record`}
          </Text>

          <View style={styles.recordRow}>
            <PulseRing active={phase === 'recording'} size={76} color={Theme.danger} />
            {phase === 'analyzing' ? (
              <View style={[styles.shutterButtonOuter, styles.shutterButtonAnalyzing]}>
                <ActivityIndicator size="small" color={Theme.onCamera} />
              </View>
            ) : (
              <PressableScale
                scaleTo={0.92}
                style={[styles.shutterButtonOuter, phase === 'recording' && styles.shutterButtonOuterRecording]}
                onPress={handleRecord}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Record sign"
              >
                <View style={[styles.shutterButtonInner, phase === 'recording' && styles.shutterButtonInnerRecording]} />
              </PressableScale>
            )}
          </View>

          <Pressable
            onPress={switchToWatch}
            disabled={busy}
            hitSlop={10}
            style={({ pressed }) => [styles.reWatchBtn, pressed && { opacity: 0.6 }]}
            accessibilityRole="button"
          >
            <Icon as={PlayCircle} size="sm" color={Theme.onCamera} />
            <Text style={styles.reWatchBottomText}>Watch reference video</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // =========================================================================
  // STEP 1 (WATCH VIDEO) OR STEP 3 (RESULT VIEW)
  // =========================================================================
  const correct = !!attempt?.is_correct;
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <PressableScale
          scaleTo={0.94}
          style={styles.backBtn}
          onPress={() => router.back()}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Glyph name="back" size={20} color={Theme.textPrimary} weight={2} />
        </PressableScale>
        <View style={styles.stepPill}>
          <Text style={styles.stepLabel}>{step === 'watch' && phase !== 'result' ? 'Step 1 of 2' : 'Step 2 of 2'}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 60 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>{phase === 'result' ? 'Result' : 'Watch the sign'}</Text>
        <Text style={styles.pageTitle} numberOfLines={2}>
          {targetLabel}
        </Text>

        {phase === 'result' && prediction ? (
          /* ================= RESULT ================= */
          <Pop style={styles.resultCard}>
            {attempt && (
              <LinearGradient
                colors={correct ? [Feature.voice.from, Feature.voice.to] : [Feature.practice.from, Feature.practice.to]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.resultTopBar}
              />
            )}
            <View style={styles.resultHeader}>
              {attempt ? (
                <Icon as={correct ? CheckCircle : XCircle} size={34} color={correct ? Theme.success : Palette.rose600} weight="fill" />
              ) : null}
              <Text style={[styles.resultTitle, attempt && { color: correct ? Theme.success : Palette.rose600 }]}>
                {attempt ? (correct ? 'Correct — well done' : 'Not quite yet') : 'Result'}
              </Text>
            </View>

            <Text style={styles.resultLabel}>We understood</Text>
            <Text style={styles.resultWord}>{formatWord(prediction.predicted_word)}</Text>
            <Text style={styles.resultTarget}>Target: {targetLabel}</Text>

            {correct ? (
              <FeedbackBadge band="green" confidence={prediction.confidence} />
            ) : (
              <View style={styles.mismatchBadge}>
                <Icon as={HandPalm} size="md" color={Palette.rose600} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.mismatchTitle}>Sign mismatch</Text>
                  <Text style={styles.mismatchSub}>
                    Detected “{formatWord(prediction.predicted_word)}” at {Math.round(prediction.confidence * 100)}%
                    confidence instead of “{targetLabel}”.
                  </Text>
                </View>
              </View>
            )}

            {attempt && (
              <>
                <Text style={styles.feedbackText}>{attempt.feedback}</Text>
                <View style={styles.statsRow}>
                  <View style={styles.xpPill}>
                    <Icon as={Lightning} size="xs" color={Theme.accentAmber} weight="fill" />
                    <Text style={styles.xpText}>+{attempt.xp_awarded} XP</Text>
                  </View>
                  <MasteryPill status={attempt.mastery_status} />
                </View>
              </>
            )}

            {saveError && (
              <View style={styles.warnBox}>
                <Icon as={Warning} size="sm" color={Theme.warning} />
                <Text style={styles.warnText}>
                  Your progress couldn't be saved ({saveError}). Check your connection.
                </Text>
              </View>
            )}
          </Pop>
        ) : (
          /* ================= WATCH ================= */
          <Enter index={0}>
            <View style={styles.videoCardLarge}>
              {videoUrl ? (
                <VideoView player={player} style={styles.video} contentFit="contain" nativeControls={false} />
              ) : (
                <View style={[styles.video, styles.center]}>
                  <Icon as={VideoCamera} size="xl" color={Theme.onCameraMuted} />
                  <Text style={styles.mutedText}>No reference video available</Text>
                </View>
              )}
            </View>

            <View style={styles.tipCard}>
              <IconTile as={Lightbulb} tone="amber" size={32} />
              <View style={{ flex: 1 }}>
                <Text style={styles.tipTitle}>Practice tips</Text>
                <Text style={styles.tipDesc}>
                  Watch the signer's hand shapes, movement direction, and start-to-finish flow.
                  Repeat the motion in the air a couple of times.
                </Text>
              </View>
            </View>
          </Enter>
        )}

        {/* Actions */}
        {phase === 'result' && prediction ? (
          <>
            <PressableScale scaleTo={0.97} style={[styles.primaryBtn, { marginTop: 24 }]} onPress={switchToCamera} accessibilityRole="button">
              <Icon as={ArrowClockwise} size="sm" color={Theme.textWhite} weight="bold" />
              <Text style={styles.primaryBtnText}>Try again</Text>
            </PressableScale>
            <PressableScale scaleTo={0.97} style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={switchToWatch} accessibilityRole="button">
              <Icon as={PlayCircle} size="md" color={Feature.learn.solid} />
              <Text style={[styles.secondaryBtnText, { color: Feature.learn.solid }]}>Re-watch reference video</Text>
            </PressableScale>
            <PressableScale scaleTo={0.97} style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={() => router.back()} accessibilityRole="button">
              <Icon as={ArrowLeft} size="sm" color={Theme.textPrimary} />
              <Text style={styles.secondaryBtnText}>Back to level</Text>
            </PressableScale>
          </>
        ) : (
          <PressableScale scaleTo={0.97} style={[styles.primaryBtn, { marginTop: 24 }]} onPress={switchToCamera} accessibilityRole="button">
            <Icon as={Camera} size="md" color={Theme.textWhite} />
            <Text style={styles.primaryBtnText}>I'm ready — open camera</Text>
            <Icon as={ArrowRight} size="sm" color={Theme.textWhite} weight="bold" />
          </PressableScale>
        )}
      </ScrollView>
    </View>
  );
}

const RECORD_RED = Theme.danger;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  mutedText: { color: Theme.onCameraMuted, fontSize: 14 },

  eyebrow: { fontSize: 13, fontWeight: '700', color: Feature.learn.solid, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.6 },

  /* Full-screen camera */
  fullScreenContainer: { flex: 1, backgroundColor: Theme.camera },
  floatingTopBar: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 12, backgroundColor: 'rgba(11,17,32,0.45)',
  },
  glassCircleBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.cameraGlass,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Theme.cameraGlassBorder, alignItems: 'center', justifyContent: 'center',
  },
  glassBtnActive: { backgroundColor: Theme.onCamera, borderColor: Theme.onCamera },
  glassBtnDisabled: { opacity: 0.4 },
  floatingCenterInfo: { flex: 1, alignItems: 'center', marginHorizontal: 12 },
  floatingSubTitle: { fontSize: 12, fontWeight: '500', color: Theme.onCameraMuted },
  floatingTargetWord: { fontSize: 18, fontWeight: '700', color: Theme.onCamera, marginTop: 1, letterSpacing: -0.2 },
  floatingStatusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.cameraGlass,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Theme.cameraGlassBorder, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
  },
  floatingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#6EE7B7' },
  floatingDotRecording: { backgroundColor: RECORD_RED },
  floatingStatusText: { color: Theme.onCamera, fontSize: 12, fontWeight: '600' },
  floatingControlsRight: { position: 'absolute', right: 16, zIndex: 22, gap: 10, alignItems: 'flex-end' },

  fullScreenGuideOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'flex-start', paddingTop: '26%', zIndex: 10 },
  wideGuideBox: { width: '86%', height: '50%', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 18 },
  cornerBracket: { position: 'absolute', width: 32, height: 32, borderColor: 'rgba(255,255,255,0.85)' },
  bracketTL: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 14 },
  bracketTR: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 14 },
  bracketBL: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 14 },
  bracketBR: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 14 },
  centerTargetBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, borderColor: Theme.cameraGlassBorder,
  },
  centerTargetBadgeText: { color: Theme.onCamera, fontSize: 13, fontWeight: '600' },

  floatingBottomSection: {
    position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 25, alignItems: 'center',
    backgroundColor: 'rgba(11,17,32,0.6)', paddingTop: 16, paddingHorizontal: 24,
  },
  floatingHintText: { color: Theme.onCameraMuted, fontSize: 13, fontWeight: '500', textAlign: 'center', marginBottom: 14 },
  recordRow: { alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  shutterButtonOuter: {
    width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: Theme.onCamera,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)',
  },
  shutterButtonOuterRecording: { borderColor: RECORD_RED, backgroundColor: 'rgba(220,38,38,0.2)' },
  shutterButtonAnalyzing: { borderColor: 'rgba(255,255,255,0.6)' },
  shutterButtonInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: RECORD_RED },
  shutterButtonInnerRecording: { width: 30, height: 30, borderRadius: 7 },
  reWatchBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8 },
  reWatchBottomText: { fontSize: 13, fontWeight: '600', color: Theme.onCamera },

  /* Watch & result */
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12,
  },
  backBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Theme.surface,
    alignItems: 'center', justifyContent: 'center', ...Theme.cardShadow,
  },
  stepPill: { backgroundColor: Theme.surfaceAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  stepLabel: { color: Theme.textSecondary, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pageTitle: { color: Theme.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6, marginBottom: 18 },

  videoCardLarge: { width: '100%', aspectRatio: 16 / 9, borderRadius: 22, overflow: 'hidden', backgroundColor: Theme.camera, ...Theme.raisedShadow },
  video: { width: '100%', height: '100%' },

  tipCard: {
    flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: Theme.surface, borderRadius: 20,
    padding: 16, marginTop: 14, ...Theme.cardShadow,
  },
  tipTitle: { fontSize: 15, fontWeight: '600', color: Theme.textPrimary, marginBottom: 4 },
  tipDesc: { fontSize: 14, color: Theme.textSecondary, lineHeight: 21 },

  primaryBtn: {
    minHeight: 52, borderRadius: 999, backgroundColor: Feature.learn.solid, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24,
  },
  primaryBtnText: { color: Theme.textWhite, fontSize: 16, fontWeight: '600' },
  secondaryBtn: {
    minHeight: 50, borderRadius: 999,
    backgroundColor: Theme.surface, ...Theme.cardShadow, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch',
  },
  secondaryBtnText: { color: Theme.textPrimary, fontSize: 15, fontWeight: '600' },

  resultCard: {
    backgroundColor: Theme.surface, borderRadius: 22, padding: 20, paddingTop: 24, overflow: 'hidden', ...Theme.raisedShadow,
  },
  resultTopBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 5 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  resultTitle: { color: Theme.textPrimary, fontSize: 18, fontWeight: '700', letterSpacing: -0.2, flex: 1 },
  resultLabel: { color: Theme.textMuted, fontSize: 13, fontWeight: '500' },
  resultWord: { color: Theme.textPrimary, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6, marginTop: 2 },
  resultTarget: { color: Theme.textSecondary, fontSize: 14, marginTop: 2, marginBottom: 6 },

  mismatchBadge: {
    flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: Palette.rose50,
    borderRadius: 14, padding: 14, marginTop: 10,
  },
  mismatchTitle: { color: Palette.rose600, fontSize: 14, fontWeight: '700' },
  mismatchSub: { color: Theme.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 19 },

  feedbackText: { color: Theme.textSecondary, fontSize: 14, lineHeight: 21, marginTop: 14 },
  statsRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Theme.border,
  },
  xpPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Theme.accentAmberLight,
    borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4,
  },
  xpText: { color: Theme.accentAmber, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  warnBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: Theme.warningLight,
    borderRadius: 12, padding: 12, marginTop: 14,
  },
  warnText: { flex: 1, color: Theme.warning, fontSize: 13, lineHeight: 18 },

  permissionWrap: { flex: 1, backgroundColor: Theme.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  permissionTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.4, color: Theme.textPrimary, marginBottom: 10, textAlign: 'center' },
  permissionDesc: { fontSize: 14, color: Theme.textSecondary, textAlign: 'center', lineHeight: 21, marginBottom: 32 },
  linkBtn: { marginTop: 16, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  linkBtnText: { color: Theme.textSecondary, fontSize: 14, fontWeight: '600' },
});
