/**
 * Demo stand-in for expo-camera (swapped in by metro.config.js).
 * Shows a placeholder instead of a live feed; recordAsync() returns a fake clip
 * that the mock backend (./api-mock) "recognises".
 */
import React from 'react';
import { StyleSheet, Text, View, ViewProps } from 'react-native';
import { useGlobalSearchParams } from 'expo-router';
import { VideoCameraSlash } from 'phosphor-react-native';
import { Theme } from '@/constants/theme';

import { setDemoTarget } from './api-mock';

export type CameraType = 'front' | 'back';
export type FlashMode = 'off' | 'on' | 'auto';

export type PermissionResponse = {
  granted: boolean;
  status: 'granted' | 'denied' | 'undetermined';
  canAskAgain: boolean;
  expires: 'never' | number;
};

const GRANTED: PermissionResponse = { granted: true, status: 'granted', canAskAgain: true, expires: 'never' };

function usePermission(): [PermissionResponse, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>] {
  return [GRANTED, async () => GRANTED, async () => GRANTED];
}

export const useCameraPermissions = usePermission;
export const useMicrophonePermissions = usePermission;

export const Camera = {
  requestCameraPermissionsAsync: async () => GRANTED,
  requestMicrophonePermissionsAsync: async () => GRANTED,
  getCameraPermissionsAsync: async () => GRANTED,
  getMicrophonePermissionsAsync: async () => GRANTED,
};

/** Tells the mock recogniser which sign the current screen is asking for. */
function TargetSync() {
  const params = useGlobalSearchParams<{ word?: string }>();
  const word = typeof params.word === 'string' ? params.word : null;
  React.useEffect(() => {
    setDemoTarget(word);
    return () => setDemoTarget(null);
  }, [word]);
  return null;
}

type Props = ViewProps & {
  facing?: CameraType;
  mode?: string;
  enableTorch?: boolean;
  onCameraReady?: () => void;
  [key: string]: any;
};

let clipCounter = 0;

export class CameraView extends React.Component<Props, { recording: boolean }> {
  state = { recording: false };
  private finish: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  componentDidMount() {
    setTimeout(() => this.props.onCameraReady?.(), 50);
  }

  componentWillUnmount() {
    this.stopRecording();
  }

  recordAsync(options: { maxDuration?: number } = {}): Promise<{ uri: string }> {
    const maxMs = (options.maxDuration ?? 3) * 1000;
    this.setState({ recording: true });
    return new Promise((resolve) => {
      this.finish = () => {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        this.finish = null;
        this.setState({ recording: false });
        clipCounter += 1;
        resolve({ uri: `demo://clip-${clipCounter}.mp4` });
      };
      this.timer = setTimeout(() => this.finish?.(), maxMs);
    });
  }

  stopRecording() {
    this.finish?.();
  }

  async takePictureAsync() {
    return { uri: 'demo://photo.jpg', width: 0, height: 0 };
  }

  async getAvailablePictureSizesAsync() {
    return [];
  }

  render() {
    const { style, children, facing = 'back' } = this.props;
    const { recording } = this.state;
    return (
      <View style={[styles.camera, style]}>
        <TargetSync />
        <View style={styles.placeholder} pointerEvents="none">
          <VideoCameraSlash size={32} color={Theme.onCameraMuted} weight="duotone" style={{ marginBottom: 10 }} />
          <Text style={styles.title}>Demo camera</Text>
          <Text style={styles.sub}>
            {recording ? 'Recording a pretend clip…' : `No real camera needed (${facing})`}
          </Text>
        </View>
        {children}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  camera: { backgroundColor: Theme.camera, overflow: 'hidden' },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: '62%',
    opacity: 0.85,
  },
  title: {
    color: Theme.onCameraMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  sub: { color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 6 },
});
