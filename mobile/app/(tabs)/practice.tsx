import React, { useRef, useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
  Platform,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { predictSignFromVideo, PredictionResult } from '../../services/predictApi';
import { Theme } from '../../constants/theme';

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

  if (!permission || !micPermission) {
    return <View style={styles.container} />;
  }

  // Permission Request Screen (Clean Studio Light)
  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={[styles.centeredContainer, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <StatusBar barStyle="dark-content" backgroundColor={Theme.background} />
        
        <View style={styles.permissionIconCircle}>
          <Ionicons name="videocam" size={44} color={Theme.primary} />
        </View>

        <Text style={styles.permissionTitle}>Camera Access Needed</Text>
        <Text style={styles.permissionDesc}>
          UrSignAI requires camera access to recognize Pakistan Sign Language gestures in real time.
        </Text>

        <View style={styles.privacyNoteBox}>
          <Ionicons name="shield-checkmark" size={20} color={Theme.primary} />
          <Text style={styles.privacyNoteText}>
            Your clips are sent securely to our server, processed in memory, and never stored. Audio is always muted and never used.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.permissionButton}
          activeOpacity={0.88}
          onPress={async () => {
            await requestPermission();
            await requestMicPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>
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

  const uploadAndPredict = async (videoUri: string) => {
    setIsUploading(true);
    try {
      const result: PredictionResult = await predictSignFromVideo(videoUri);
      setLastPrediction(result);
      setIsUploading(false);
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
          : "Cannot reach the server. Check that the laptop and phone are on the same WiFi and uvicorn is running.";
      Alert.alert('Prediction error', displayMsg);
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
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={() => router.push('/(tabs)')}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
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
      >
        <Ionicons name="chatbubbles" size={13} color="#00F29D" />
        <Text style={styles.switchBannerText}>
          Continuous sentence? <Text style={styles.switchBannerLink}>Try Module 5 Sign to Voice →</Text>
        </Text>
      </TouchableOpacity>

      {/* Top-Right Floating Camera Controls (Flip & Flash) */}
      <View style={[styles.cameraOverlayControls, { top: insets.top + 58 }]}>
        <TouchableOpacity
          style={styles.glassIconButton}
          onPress={toggleFacing}
          activeOpacity={0.8}
        >
          <Ionicons name="camera-reverse" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.glassIconButton,
            torchEnabled && styles.glassIconButtonActive,
            facing === 'front' && styles.glassIconButtonDisabled,
          ]}
          onPress={() => setTorchEnabled((enabled) => !enabled)}
          disabled={facing === 'front'}
          activeOpacity={0.8}
        >
          <Ionicons
            name={torchEnabled ? 'flash' : 'flash-outline'}
            size={20}
            color={facing === 'front' ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      {/* 3. Center Guide Corners Overlay (Spanning Full Viewport) */}
      <View style={styles.frameOverlay} pointerEvents="none">
        <View style={styles.guideBox}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
          
          <View style={styles.centerAimBadge}>
            <MaterialCommunityIcons name="hand-back-right" size={15} color="#00F29D" />
            <Text style={styles.centerAimText}>Signing Area</Text>
          </View>
        </View>
      </View>

      {/* 4. Bottom Floating Prediction or Instruction Output */}
      <View style={[styles.cameraBottomOverlay, { bottom: insets.bottom + 88 }]}>
        {lastPrediction && !isRecording && !isUploading ? (
          <View style={styles.predictionCard}>
            <View style={styles.predictionRow}>
              <View style={styles.predictionLeft}>
                <View style={styles.predictionTagRow}>
                  <View style={styles.predictionDot} />
                  <Text style={styles.predictionSubText}>LAST DETECTED SIGN</Text>
                </View>
                <Text style={styles.predictionTitle}>{lastPrediction.predicted_word}</Text>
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
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={16} color={Theme.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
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
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.analyzingText}>Analyzing gesture with AI...</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.translateCta, isRecording && styles.translateCtaRecording]}
            onPress={handleRecordPress}
            disabled={isRecording}
            activeOpacity={0.88}
          >
            <View style={[styles.ctaDot, isRecording && styles.ctaDotRecording]} />
            <Text style={styles.translateCtaText}>
              {isRecording ? 'Recording Sign (2.5s)...' : 'Start Sign Translation'}
            </Text>
            {!isRecording && (
              <Ionicons name="videocam" size={20} color="#FFFFFF" style={styles.ctaIcon} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  switchBanner: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 157, 0.3)',
    zIndex: 10,
    marginTop: 2,
  },
  switchBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  switchBannerLink: {
    fontWeight: '800',
    color: '#00F29D',
    textDecorationLine: 'underline',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleCenter: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  greetingDesc: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 1,
  },
  statusIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00F29D',
  },
  liveDotRecording: {
    backgroundColor: '#EF4444',
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  cameraOverlayControls: {
    position: 'absolute',
    right: 16,
    gap: 12,
    zIndex: 10,
  },
  glassIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassIconButtonActive: {
    backgroundColor: Theme.primary,
    borderColor: Theme.primary,
  },
  glassIconButtonDisabled: {
    opacity: 0.35,
  },
  frameOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  guideBox: {
    width: '90%',
    height: '62%',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerAimBadge: {
    position: 'absolute',
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 157, 0.35)',
  },
  centerAimText: {
    color: '#00F29D',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderColor: '#00F29D',
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 14,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 14,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 14,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 14,
  },
  cameraBottomOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 10,
  },
  instructionCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  instructionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  instructionSub: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  predictionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...Theme.cardShadow,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  predictionLeft: {
    flex: 1,
    marginRight: 8,
  },
  predictionTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  predictionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Theme.primary,
  },
  predictionSubText: {
    fontSize: 10,
    fontWeight: '800',
    color: Theme.textMuted,
    letterSpacing: 0.8,
  },
  predictionTitle: {
    color: Theme.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  predictionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  confidenceBadge: {
    backgroundColor: Theme.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  confidenceValue: {
    color: Theme.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  closeCardBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 10,
  },
  translateCta: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: Theme.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...Theme.cardShadow,
  },
  translateCtaRecording: {
    backgroundColor: '#EF4444',
  },
  ctaDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  ctaDotRecording: {
    backgroundColor: '#FFFFFF',
    transform: [{ scale: 1.2 }],
  },
  translateCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  ctaIcon: {
    marginLeft: 2,
  },
  analyzingCard: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: Theme.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...Theme.cardShadow,
  },
  analyzingText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: Theme.background,
  },
  permissionIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  permissionTitle: {
    color: Theme.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  permissionDesc: {
    color: Theme.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  privacyNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 30,
    ...Theme.cardShadow,
  },
  privacyNoteText: {
    flex: 1,
    fontSize: 12,
    color: Theme.textSecondary,
    lineHeight: 18,
  },
  permissionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Theme.primary,
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: 16,
    width: '100%',
    ...Theme.cardShadow,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
