'use client';

import { useRef, useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  CameraType,
  FlashMode,
} from 'expo-camera';
import { Camera as CameraIcon, ArrowsClockwise, Lightning, LightningSlash } from 'phosphor-react-native';

export interface CapturedPhoto {
  uri: string;
  width?: number;
  height?: number;
}

interface CameraViewProps {
  onCapture: (photo: CapturedPhoto) => void;
}

export function TryOnCamera({ onCapture }: CameraViewProps) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [busy, setBusy] = useState(false);

  const takePhoto = useCallback(async () => {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.92 });
      if (photo?.uri) {
        onCapture({ uri: photo.uri, width: photo.width, height: photo.height });
      }
    } finally {
      setBusy(false);
    }
  }, [busy, onCapture]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#ec4899" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <CameraIcon size={56} weight="fill" color="#ec4899" />
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionText}>
          AI TryOn uses the camera so you can see clothes on yourself in real time.
        </Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission} activeOpacity={0.8}>
          <Text style={styles.permissionButtonText}>Allow camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        flash={flash}
        zoom={0}
      />

      {/* Top controls */}
      <View style={styles.topControls}>
        <TouchableOpacity style={styles.controlButton} onPress={() => setFlash(f => (f === 'on' ? 'off' : 'on'))} activeOpacity={0.7}>
          {flash === 'on'
            ? <Lightning size={22} weight="fill" color="#ffd93d" />
            : <LightningSlash size={22} weight="regular" color="#fff" />}
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={() => setFacing(f => (f === 'back' ? 'front' : 'back'))} activeOpacity={0.7}>
          <ArrowsClockwise size={22} weight="regular" color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Capture button */}
      <View style={styles.bottomControls}>
        <TouchableOpacity
          style={[styles.captureButton, busy && styles.captureButtonBusy]}
          onPress={takePhoto}
          disabled={busy}
          activeOpacity={0.8}
        >
          <View style={styles.captureInner} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  center: { flex: 1, backgroundColor: '#fef7fb', alignItems: 'center', justifyContent: 'center', padding: 32 },
  permissionTitle: { fontSize: 22, fontWeight: '800', color: '#1f1a1d', marginTop: 16 },
  permissionText: { fontSize: 14, color: '#6b5e68', textAlign: 'center', marginTop: 8, lineHeight: 21 },
  permissionButton: { marginTop: 24, backgroundColor: '#ec4899', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 28 },
  permissionButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  topControls: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  controlButton: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center', justifyContent: 'center',
  },
  bottomControls: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    alignItems: 'center', paddingBottom: 36, paddingTop: 16,
  },
  captureButton: {
    width: 76, height: 76, borderRadius: 38,
    borderWidth: 4, borderColor: '#fff',
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  captureButtonBusy: { opacity: 0.6 },
  captureInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff' },
});
