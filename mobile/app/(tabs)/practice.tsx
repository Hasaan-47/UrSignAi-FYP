import React, { useRef, useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import {
  ArrowRight, Camera, CameraRotate, CaretLeft, ChatText, Lightning, LightningSlash, Record, ShieldCheck, Stop, X,
} from 'phosphor-react-native';
import { Icon } from '@/components/ui/Icon';
import { Enter, Pop, PulseRing, haptic } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { PressableScale } from '@/components/ui/PressableScale';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatWord } from '@/services/learningApi';
import { predictSignFromVideo, PredictionResult } from '../../services/predictApi';
import { pickWebVideo } from '../../lib/webVideoPicker';
import { Feature, Theme } from '../../constants/theme';

const RECORDING_DURATION_MS = 2500;

export default function PracticeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [lastPrediction, setLastPrediction] = useState<PredictionResult | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  // Auto-dismiss the last prediction card after 4.5 seconds so camera view stays completely clear
  useEffect(() => {
    if (!lastPrediction) return;
    const timer = setTimeout(() => {
      setLastPrediction(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [lastPrediction]);

  const uploadAndPredict = async (videoUri: string) => {
    setIsUploading(true);
    try {
      const result: PredictionResult = await predictSignFromVideo(videoUri);
      setLastPrediction(result);
      setIsUploading(false);
      if (result.feedback_band === 'green') haptic.success();
      router.push({
        pathname: '/practice/result',
        params: {
          predicted_word: result.predicted_word,
          confidence: String(result.confidence),
          feedback_band: result.feedback_band,
        },
      });
    } catch (error: any) {
      setIsUploading(false);
      const rawMsg = error?.message;
      const displayMsg =
        rawMsg && rawMsg !== 'Network request failed'
          ? rawMsg
          : 'Cannot reach the AI server right now. Please try again in a moment.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(displayMsg);
      } else {
        Alert.alert('Prediction error', displayMsg);
      }
    }
  };

  if (Platform.OS === 'web') {
    const handleWebPick = async () => {
      if (isUploading) return;
      const picked = await pickWebVideo();
      if (!picked) return;
      await uploadAndPredict(picked.uri);
    };

    return (
      <View style={[styles.centeredContainer, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />
        <Enter index={0} style={{ alignItems: 'center' }}>
          <Icon as={Camera} size={64} color={Feature.practice.solid} weight="duotone" style={{ marginBottom: 16 }} />
          <Text style={styles.permissionEyebrow}>AI Sign Practice</Text>
          <Text style={styles.permissionTitle}>Record or Upload a Sign Clip</Text>
          <Text style={styles.permissionDesc}>
            Capture a short 2–3 second Pakistan Sign Language clip with your phone camera or upload a video to get instant Green / Amber / Red AI feedback.
          </Text>
        </Enter>

        <Enter index={1} style={{ alignSelf: 'stretch' }}>
          <View style={styles.privacyNoteBox}>
            <Icon as={ShieldCheck} size="md" color={Feature.practice.solid} weight="duotone" />
            <Text style={styles.privacyNoteText}>
              Processed in memory via MediaPipe 3D Hand Landmarks + BiLSTM Self-Attention (91.85% Top-1 accuracy). Clips are never stored.
            </Text>
          </View>
        </Enter>

        <Enter index={2} style={{ alignSelf: 'stretch' }}>
          <PressableScale
            scaleTo={0.96}
            accessibilityRole="button"
            disabled={isUploading}
            onPress={handleWebPick}
          >
            <LinearGradient colors={[Feature.practice.from, Feature.practice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.permissionButton}>
              {isUploading ? (
                <>
                  <ActivityIndicator color={Theme.textWhite} />
                  <Text style={styles.permissionButtonText}>Analyzing Sign...</Text>
                </>
              ) : (
                <>
                  <Text style={styles.permissionButtonText}>Record / Upload Sign Video</Text>
                  <Icon as={ArrowRight} size="sm" color={Theme.textWhite} weight="bold" />
                </>
              )}
            </LinearGradient>
          </PressableScale>
        </Enter>
      </View>
    );
  }

  if (!permission || !micPermission) {
    return <View style={styles.container} />;
  }

  // Permission Request Screen
  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={[styles.centeredContainer, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />

        <Enter index={0} style={{ alignItems: 'center' }}>
          <Icon as={Camera} size={64} color={Feature.practice.solid} weight="duotone" style={{ marginBottom: 16 }} />
          <Text style={styles.permissionEyebrow}>Practice</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionDesc}>
            UrSignAI requires camera access to recognize Pakistan Sign Language gestures in real time.
          </Text>
        </Enter>

        <Enter index={1} style={{ alignSelf: 'stretch' }}>
          <View style={styles.privacyNoteBox}>
            <Icon as={ShieldCheck} size="md" color={Feature.practice.solid} weight="duotone" />
            <Text style={styles.privacyNoteText}>
              Your clips are sent securely to our server, processed in memory, and never stored. Audio is always muted and never used.
            </Text>
          </View>
        </Enter>

        <Enter index={2} style={{ alignSelf: 'stretch' }}>
          <PressableScale
            scaleTo={0.96}
            accessibilityRole="button"
            accessibilityLabel="Grant camera and microphone permissions"
            onPress={async () => {
              await requestPermission();
              await requestMicPermission();
            }}
          >
            <LinearGradient colors={[Feature.practice.from, Feature.practice.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.permissionButton}>
              <Text style={styles.permissionButtonText}>Grant Permissions</Text>
              <Icon as={ArrowRight} size="sm" color={Theme.textWhite} weight="bold" />
            </LinearGradient>
          </PressableScale>
        </Enter>
      </View>
    );
  }

  const toggleFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
    setTorchEnabled(false);
  };

  const handleRecordPress = async () => {
    if (!cameraRef.current || isRecording || isUploading) return;

    try {
      setLastPrediction(null);
      setIsRecording(true);
      haptic.record();
      const recordPromise = cameraRef.current.recordAsync({
        maxDuration: 2.5,
      });

      setTimeout(() => {
        cameraRef.current?.stopRecording();
      }, RECORDING_DURATION_MS);

      const video = await recordPromise;
      setIsRecording(false);

      if (!video?.uri) {
        throw new Error('Recording failed — no video URI returned.');
      }

      await uploadAndPredict(video.uri);
    } catch (error: any) {
      setIsRecording(false);
      setIsUploading(false);
      Alert.alert('Recording error', error?.message ?? 'Something went wrong while recording.');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* 1. Full-Screen Edge-to-Edge Camera View */}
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

      {/* 2. Top Floating Header Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.glassButton}
          activeOpacity={0.7}
          onPress={() => router.push('/(tabs)')}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
        >
          <Icon as={CaretLeft} size="md" color={Theme.onCamera} weight="bold" />
        </TouchableOpacity>

        <View style={styles.navTitleCenter}>
          <Text style={styles.navTitle}>Live PSL Practice</Text>
          <Text style={styles.greetingDesc}>Full-screen gesture tracking</Text>
        </View>

        <View style={styles.statusIndicatorPill}>
          <View style={[styles.liveDot, isRecording && styles.liveDotRecording]} />
          <Text style={styles.statusLabel}>
            {isRecording ? 'REC' : isUploading ? 'AI' : 'READY'}
          </Text>
        </View>
      </View>

      {/* Switch to Module 5 Floating Pill */}
      <TouchableOpacity
        style={styles.switchBanner}
        activeOpacity={0.85}
        onPress={() => router.push('/(tabs)/translate')}
        accessibilityRole="link"
      >
        <Icon as={ChatText} size="xs" color={Theme.onCameraMuted} />
        <Text style={styles.switchBannerText}>
          Continuous sentence? <Text style={styles.switchBannerLink}>Try Sign to Voice</Text>
        </Text>
      </TouchableOpacity>

      {/* Right-side Floating Camera Controls (Flip & Torch) */}
      <View style={[styles.cameraOverlayControls, { top: insets.top + 104 }]}>
        <TouchableOpacity
          style={styles.glassButton}
          onPress={toggleFacing}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Flip camera"
        >
          <Icon as={CameraRotate} size="md" color={Theme.onCamera} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.glassButton,
            torchEnabled && styles.glassButtonActive,
            facing === 'front' && styles.glassButtonDisabled,
          ]}
          onPress={() => setTorchEnabled((enabled) => !enabled)}
          disabled={facing === 'front'}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={torchEnabled ? 'Turn torch off' : 'Turn torch on'}
          accessibilityState={{ selected: torchEnabled, disabled: facing === 'front' }}
        >
          <Icon
            as={torchEnabled ? Lightning : LightningSlash}
            size="md"
            color={Theme.onCamera}
            weight={torchEnabled ? 'fill' : 'regular'}
          />
        </TouchableOpacity>
      </View>

      {/* 3. Center Guide Corners Overlay */}
      <View style={styles.frameOverlay} pointerEvents="none">
        <View style={styles.guideBox}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />

          <View style={styles.centerAimBadge}>
            <View style={styles.aimDot} />
            <Text style={styles.centerAimText}>Signing Area</Text>
          </View>
        </View>
      </View>

      {/* 4. Bottom Floating Prediction or Instruction Output */}
      <View style={[styles.cameraBottomOverlay, { bottom: insets.bottom + 92 }]}>
        {lastPrediction && !isRecording && !isUploading ? (
          <Pop from={0.94} style={styles.predictionCard}>
            <View style={styles.predictionRow}>
              <View style={styles.predictionLeft}>
                <View style={styles.predictionTagRow}>
                  <View style={styles.predictionDot} />
                  <Text style={styles.predictionSubText}>LAST DETECTED SIGN</Text>
                </View>
                <Text style={styles.predictionTitle}>{formatWord(lastPrediction.predicted_word)}</Text>
              </View>
              <View style={styles.predictionRight}>
                <View style={styles.confidenceBadge}>
                  <Text style={styles.confidenceValue}>
                    {Math.round(lastPrediction.confidence * 100)}%
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeCardBtn}
                  onPress={() => setLastPrediction(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss prediction"
                >
                  <Icon as={X} size="xs" color={Theme.textSecondary} weight="bold" />
                </TouchableOpacity>
              </View>
            </View>
          </Pop>
        ) : (
          <View style={styles.instructionCard}>
            <Text style={styles.instructionTitle}>
              {isRecording ? 'Translating PSL Gesture...' : 'Ready to translate'}
            </Text>
            <Text style={styles.instructionSub}>
              {isRecording
                ? 'Keep performing the sign steadily for 2.5s'
                : 'Press the button below and perform your gesture'}
            </Text>
          </View>
        )}
      </View>

      {/* 5. Primary Action Record Button Bar */}
      <View style={[styles.controls, { bottom: insets.bottom + 18 }]}>
        {isUploading ? (
          <View style={styles.analyzingCard}>
            <ActivityIndicator size="small" color={Theme.textWhite} />
            <Text style={styles.analyzingText}>Analyzing gesture with AI...</Text>
          </View>
        ) : (
          <PressableScale
            scaleTo={0.96}
            onPress={handleRecordPress}
            disabled={isRecording}
            accessibilityRole="button"
            accessibilityLabel={isRecording ? 'Recording sign' : 'Start sign translation'}
          >
            <LinearGradient
              colors={isRecording ? [Theme.danger, '#B91C1C'] : [Feature.practice.from, Feature.practice.to]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.translateCta}
            >
              <View style={styles.ctaIconWrap}>
                <PulseRing active={isRecording} size={30} color="#FFFFFF" />
                <Icon
                  as={isRecording ? Stop : Record}
                  size="md"
                  color={Theme.textWhite}
                  weight="fill"
                />
              </View>
              <Text style={styles.translateCtaText}>
                {isRecording ? 'Recording Sign (2.5s)...' : 'Start Sign Translation'}
              </Text>
            </LinearGradient>
          </PressableScale>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.camera },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 10,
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
  glassButtonActive: { backgroundColor: Feature.practice.solid, borderColor: Feature.practice.solid },
  glassButtonDisabled: { opacity: 0.4 },
  switchBanner: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.cameraGlass,
    minHeight: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    zIndex: 10,
    marginTop: 4,
  },
  switchBannerText: { fontSize: 12, fontWeight: '500', color: Theme.onCameraMuted },
  switchBannerLink: { fontWeight: '600', color: Theme.primarySoft, textDecorationLine: 'underline' },
  navTitleCenter: { alignItems: 'center' },
  navTitle: { fontSize: 17, fontWeight: '700', color: Theme.onCamera, letterSpacing: -0.2 },
  greetingDesc: { fontSize: 12, fontWeight: '500', color: Theme.onCameraMuted, marginTop: 1 },
  statusIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
    gap: 6,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Theme.accentMint },
  liveDotRecording: { backgroundColor: Theme.danger },
  statusLabel: { fontSize: 11, fontWeight: '700', color: Theme.onCamera, letterSpacing: 0.6 },
  cameraOverlayControls: { position: 'absolute', right: 16, gap: 12, zIndex: 10 },
  frameOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  guideBox: { width: '88%', height: '58%', alignItems: 'center', justifyContent: 'center' },
  centerAimBadge: {
    position: 'absolute',
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.cameraGlass,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
  },
  aimDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Theme.accentMint },
  centerAimText: { color: Theme.onCamera, fontSize: 12, fontWeight: '600' },
  corner: { position: 'absolute', width: 32, height: 32, borderColor: 'rgba(255,255,255,0.85)' },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 14 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 14 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 14 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 14 },
  cameraBottomOverlay: { position: 'absolute', left: 16, right: 16, zIndex: 10 },
  instructionCard: {
    backgroundColor: Theme.cameraGlass,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.cameraGlassBorder,
  },
  instructionTitle: { color: Theme.onCamera, fontSize: 15, fontWeight: '600' },
  instructionSub: { color: Theme.onCameraMuted, fontSize: 13, marginTop: 2 },
  predictionCard: {
    backgroundColor: Theme.surface,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    ...Theme.raisedShadow,
  },
  predictionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  predictionLeft: { flex: 1, marginRight: 8 },
  predictionTagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  predictionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Feature.practice.solid },
  predictionSubText: { fontSize: 11, fontWeight: '600', color: Theme.textMuted, letterSpacing: 0.8 },
  predictionTitle: {
    color: Theme.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  predictionRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confidenceBadge: { backgroundColor: Feature.practice.tint, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  confidenceValue: { color: Feature.practice.solid, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  closeCardBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: { position: 'absolute', left: 16, right: 16, alignItems: 'stretch', zIndex: 10 },
  translateCta: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  ctaIconWrap: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  translateCtaText: { color: Theme.textWhite, fontSize: 16, fontWeight: '600' },
  analyzingCard: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Feature.practice.to,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  analyzingText: { color: Theme.textWhite, fontSize: 15, fontWeight: '600' },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: Theme.background,
  },
  permissionEyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: Feature.practice.solid,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  permissionTitle: {
    color: Theme.textPrimary,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 8,
    textAlign: 'center',
  },
  permissionDesc: {
    color: Theme.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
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
    marginBottom: 28,
    ...Theme.cardShadow,
  },
  privacyNoteText: { flex: 1, fontSize: 13, color: Theme.textSecondary, lineHeight: 19 },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  permissionButtonText: { color: Theme.textWhite, fontSize: 16, fontWeight: '600' },
});
