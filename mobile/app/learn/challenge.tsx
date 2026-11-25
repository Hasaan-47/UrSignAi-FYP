import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraType, CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppColors, FontSize, Radius, Spacing } from '../../constants/app-theme';
import FeedbackBadge from '../../components/FeedbackBadge';
import MasteryPill from '../../components/MasteryPill';
import { predictSignFromVideo, PredictionResult } from '../../services/predictApi';
import { logAttempt, formatWord, AttemptResponse } from '../../services/learningApi';

const RECORDING_DURATION_MS = 2500;
const MINT_BORDER = '#BFE8D4';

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
      } catch (e: any) {
        setSaveError(e?.message ?? 'Could not save this attempt.');
      }

      setPhase('result');
    } catch (e: any) {
      setPhase('idle');
      Alert.alert('Something went wrong', e?.message ?? 'Could not process your recording. Please try again.');
    }
  };

  // ----- Permission screen -----
  if (!permission || !micPermission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={[styles.permissionWrap, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.permissionIcon}>
          <Ionicons name="videocam" size={44} color={AppColors.primary} />
        </View>
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionDesc}>
          We need your camera to check your sign. Clips are sent securely to our server, processed in
          memory, and never stored. Audio is muted and never used.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={async () => {
            await requestPermission();
            await requestMicPermission();
          }}
        >
          <Text style={styles.primaryBtnText}>Grant permissions</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkBtn} onPress={() => router.back()}>
          <Text style={styles.linkBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const busy = phase === 'recording' || phase === 'analyzing';

  // =========================================================================
  // STEP 2: FULL-SCREEN CAMERA VIEW (Edge-to-Edge like Practice Tab)
  // =========================================================================
  if (step === 'camera' && phase !== 'result') {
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
            onPress={switchToWatch}
            disabled={busy}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.floatingCenterInfo}>
            <Text style={styles.floatingSubTitle}>TARGET SIGN</Text>
            <Text style={styles.floatingTargetWord} numberOfLines={1}>
              {targetLabel}
            </Text>
          </View>

          <View style={styles.floatingStatusPill}>
            <View
              style={[
                styles.floatingDot,
                phase === 'recording' && styles.floatingDotRecording,
              ]}
            />
            <Text style={styles.floatingStatusText}>
              {phase === 'recording' ? 'REC' : phase === 'analyzing' ? 'AI' : 'READY'}
            </Text>
          </View>
        </View>

        {/* 3. Top-Right Floating Camera Controls (Flip & Torch) */}
        <View style={[styles.floatingControlsRight, { top: insets.top + 62 }]}>
          <TouchableOpacity
            style={styles.glassCircleBtn}
            onPress={toggleFacing}
            disabled={busy}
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
            disabled={facing === 'front' || busy}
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
            <View style={[styles.cornerBracket, styles.bracketTL]} />
            <View style={[styles.cornerBracket, styles.bracketTR]} />
            <View style={[styles.cornerBracket, styles.bracketBL]} />
            <View style={[styles.cornerBracket, styles.bracketBR]} />

            <View style={styles.centerTargetBadge}>
              <Ionicons name="hand-right" size={15} color="#00F29D" />
              <Text style={styles.centerTargetBadgeText}>
                {phase === 'recording' ? 'Recording Gesture' : `Sign "${targetLabel}" Here`}
              </Text>
            </View>
          </View>
        </View>

        {/* 5. Bottom Floating Action Controls */}
        <View style={[styles.floatingBottomSection, { paddingBottom: insets.bottom + 16 }]}>
          {/* Status / Hint Card */}
          <View style={styles.floatingHintCard}>
            <Text style={styles.floatingHintText}>
              {phase === 'recording'
                ? 'Recording sign (2.5s)... keep going!'
                : phase === 'analyzing'
                ? `AI is verifying "${targetLabel}"...`
                : `Align your hand inside brackets and tap record for "${targetLabel}"`}
            </Text>
          </View>

          {/* Record Button Container */}
          <View style={styles.recordRow}>
            {phase === 'analyzing' ? (
              <View style={[styles.shutterButtonOuter, styles.shutterButtonAnalyzing]}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.shutterButtonOuter,
                  phase === 'recording' && styles.shutterButtonOuterRecording,
                ]}
                onPress={handleRecord}
                disabled={busy}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.shutterButtonInner,
                    phase === 'recording' && styles.shutterButtonInnerRecording,
                  ]}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Re-Watch Button */}
          <TouchableOpacity
            style={styles.reWatchBottomPill}
            onPress={switchToWatch}
            disabled={busy}
            activeOpacity={0.8}
          >
            <Ionicons name="play" size={13} color="#00F29D" />
            <Text style={styles.reWatchBottomText}>Watch Reference Video</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // =========================================================================
  // STEP 1 (WATCH VIDEO) OR STEP 3 (RESULT VIEW)
  // =========================================================================
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" backgroundColor={AppColors.background} />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          disabled={busy}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color={AppColors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topLabel}>
            {step === 'watch' ? 'Step 1 • Watch Sign' : 'Step 2 • Practice Result'}
          </Text>
          <Text style={styles.topWord} numberOfLines={1}>
            {targetLabel}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <View
            style={[
              styles.dot,
              phase === 'recording' && { backgroundColor: AppColors.danger },
            ]}
          />
          <Text style={styles.statusText}>
            {phase === 'result' ? 'DONE' : 'WATCH'}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.md,
          paddingBottom: insets.bottom + 60,
        }}
        showsVerticalScrollIndicator={false}
      >
        {phase === 'result' && prediction ? (
          /* ================= STEP 3: RESULT SCREEN ================= */
          <View style={styles.resultCard}>
            {attempt ? (
              <View style={styles.resultHeader}>
                <View
                  style={[
                    styles.resultIcon,
                    {
                      backgroundColor: attempt.is_correct
                        ? AppColors.primaryLight
                        : AppColors.dangerLight,
                    },
                  ]}
                >
                  <Ionicons
                    name={attempt.is_correct ? 'checkmark-circle' : 'close-circle'}
                    size={38}
                    color={attempt.is_correct ? AppColors.primary : AppColors.danger}
                  />
                </View>
                <Text style={styles.resultTitle}>
                  {attempt.is_correct ? 'Correct! Well Done' : 'Not quite yet'}
                </Text>
              </View>
            ) : (
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>Result</Text>
              </View>
            )}

            <Text style={styles.resultLabel}>We Understood</Text>
            <Text style={styles.resultWord}>{formatWord(prediction.predicted_word)}</Text>
            <Text style={styles.resultTarget}>Target Sign: {targetLabel}</Text>

            {/* If correct, show green badge. If mismatch, show clear amber badge */}
            {attempt?.is_correct ? (
              <FeedbackBadge band="green" confidence={prediction.confidence} />
            ) : (
              <View style={styles.mismatchBadge}>
                <Ionicons name="alert-circle" size={22} color="#B45309" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.mismatchTitle}>Sign Mismatch</Text>
                  <Text style={styles.mismatchSub}>
                    The AI detected "{formatWord(prediction.predicted_word)}" ({Math.round(prediction.confidence * 100)}% match) instead of "{targetLabel}".
                  </Text>
                </View>
              </View>
            )}

            {attempt && (
              <>
                <Text style={styles.feedbackText}>{attempt.feedback}</Text>
                <View style={styles.statsRow}>
                  <View style={styles.xpPill}>
                    <Ionicons name="flash" size={14} color={AppColors.accentDark} />
                    <Text style={styles.xpText}>+{attempt.xp_awarded} XP</Text>
                  </View>
                  <MasteryPill status={attempt.mastery_status} />
                </View>
              </>
            )}

            {saveError && (
              <View style={styles.warnBox}>
                <Ionicons name="warning" size={16} color={AppColors.accentDark} />
                <Text style={styles.warnText}>
                  Your progress couldn't be saved ({saveError}). Check your connection.
                </Text>
              </View>
            )}

            {/* Action Buttons */}
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: Spacing.lg, alignSelf: 'stretch' }]}
              onPress={switchToCamera}
              activeOpacity={0.88}
            >
              <Ionicons name="camera" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Try on Full Camera Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, { marginTop: 10 }]}
              onPress={switchToWatch}
              activeOpacity={0.85}
            >
              <Ionicons name="play-circle-outline" size={18} color={AppColors.primary} />
              <Text style={[styles.secondaryBtnText, { color: AppColors.primary }]}>
                Re-watch Reference Video
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, { marginTop: 8 }]}
              onPress={() => router.back()}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>Back to Level</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ================= STEP 1: WATCH VIDEO SCREEN ================= */
          <View style={styles.flowSection}>
            <Text style={styles.sectionLabel}>1. Watch & Memorize the Sign</Text>
            <View style={styles.videoCardLarge}>
              {videoUrl ? (
                <VideoView
                  player={player}
                  style={styles.video}
                  contentFit="contain"
                  nativeControls={false}
                />
              ) : (
                <View style={[styles.video, styles.center]}>
                  <Text style={styles.mutedText}>No video available</Text>
                </View>
              )}
            </View>

            <View style={styles.tipCard}>
              <View style={styles.tipHeaderRow}>
                <Ionicons name="bulb-outline" size={20} color={AppColors.primary} />
                <Text style={styles.tipTitle}>Practice Tips</Text>
              </View>
              <Text style={styles.tipDesc}>
                Watch the signer's hand shapes, movement direction, and start-to-finish flow.
                Repeat the motion in the air a couple of times.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: Spacing.lg }]}
              onPress={switchToCamera}
              activeOpacity={0.88}
            >
              <Ionicons name="videocam" size={20} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>I'm Ready — Open Full Camera</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AppColors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  mutedText: { color: AppColors.textMuted, fontSize: FontSize.sm },

  /* Full Screen Camera Styles */
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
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
  floatingSubTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00F29D',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  floatingTargetWord: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 1,
  },
  floatingStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  floatingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00F29D',
  },
  floatingDotRecording: {
    backgroundColor: '#FF4343',
    transform: [{ scale: 1.2 }],
  },
  floatingStatusText: {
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

  /* Wide Guide Brackets */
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
  centerTargetBadgeText: {
    color: '#00F29D',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Floating Bottom Section */
  floatingBottomSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingTop: 12,
  },
  floatingHintCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 12,
    maxWidth: '90%',
  },
  floatingHintText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  recordRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  shutterButtonOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  shutterButtonOuterRecording: {
    borderColor: '#FF4343',
    backgroundColor: 'rgba(255, 67, 67, 0.25)',
  },
  shutterButtonAnalyzing: {
    borderColor: '#00F29D',
    backgroundColor: 'rgba(0, 242, 157, 0.2)',
  },
  shutterButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF4343',
  },
  shutterButtonInnerRecording: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FF4343',
  },
  reWatchBottomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 157, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  reWatchBottomText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#00F29D',
  },

  /* Standard Watch and Result Screen Styles */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: AppColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: { color: AppColors.textSecondary, fontSize: 12, fontWeight: '700' },
  topWord: { color: AppColors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.primaryLight,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: AppColors.primary },
  statusText: { color: AppColors.primary, fontSize: 11, fontWeight: '800' },

  flowSection: {
    marginTop: Spacing.xs,
  },
  sectionLabel: {
    color: AppColors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    marginBottom: 8,
  },

  videoCardLarge: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: MINT_BORDER,
  },
  video: { width: '100%', height: '100%' },

  tipCard: {
    backgroundColor: AppColors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    padding: 16,
    marginTop: 16,
  },
  tipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: AppColors.textPrimary,
  },
  tipDesc: {
    fontSize: 13,
    color: AppColors.textSecondary,
    lineHeight: 20,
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
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: FontSize.sm, fontWeight: '800' },
  secondaryBtn: {
    height: 50,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: AppColors.border,
    backgroundColor: AppColors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'stretch',
  },
  secondaryBtnText: { color: AppColors.textPrimary, fontSize: FontSize.sm, fontWeight: '800' },

  resultCard: {
    marginTop: Spacing.xs,
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: MINT_BORDER,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  resultHeader: { alignItems: 'center', gap: 8, marginBottom: Spacing.md },
  resultIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTitle: { color: AppColors.textPrimary, fontSize: FontSize.lg, fontWeight: '900' },
  resultLabel: {
    color: AppColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  resultWord: {
    color: AppColors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '900',
    marginTop: 4,
    textAlign: 'center',
  },
  resultTarget: { color: AppColors.textSecondary, fontSize: FontSize.sm, marginBottom: 8 },

  mismatchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: Radius.md,
    padding: 14,
    marginVertical: 12,
    alignSelf: 'stretch',
  },
  mismatchTitle: {
    color: '#B45309',
    fontSize: 13,
    fontWeight: '800',
  },
  mismatchSub: {
    color: '#78350F',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },

  feedbackText: {
    color: AppColors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: Spacing.md },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: AppColors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  xpText: { color: AppColors.accentDark, fontSize: 11, fontWeight: '800' },
  warnBox: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: AppColors.accentLight,
    borderRadius: Radius.sm,
    padding: 10,
    marginTop: 10,
  },
  warnText: { color: AppColors.accentDark, fontSize: 12, flex: 1, lineHeight: 16 },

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
  linkBtn: { marginTop: Spacing.md, padding: Spacing.sm },
  linkBtnText: { color: AppColors.textSecondary, fontSize: FontSize.sm, fontWeight: '700' },
});
