'use client';

import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useGarments, useTryOnHistory } from '@/hooks/useGarments';
import { useAppStore } from '@/components/Providers';
import { getLastCapture } from '@/lib/store/lastCapture';
import { X, DownloadSimple, ShareFat, ArrowClockwise, CheckCircle } from 'phosphor-react-native';
import { APP_COLORS } from '@/constants';

export default function TryOnResultScreen() {
  const router = useRouter();
  const capture = getLastCapture();
  const photoUri = capture?.photoUri;
  const garmentId = capture?.garmentId || '';
  const { getGarment } = useGarments();
  const { addTryOnPhoto } = useTryOnHistory();
  const spendCredit = useAppStore(s => s.spendCredit);
  const [garmentName, setGarmentName] = useState<string>('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (garmentId) {
      const g = getGarment(garmentId);
      if (g) setGarmentName(g.name);
    }
  }, [garmentId, getGarment]);

  const handleSave = useCallback(() => {
    if (!photoUri || saved) return;
    addTryOnPhoto({
      id: 'p_' + Date.now().toString(36),
      garmentId: garmentId || undefined,
      garmentName: garmentName || undefined,
      photoUri,
      createdAt: new Date().toISOString(),
    });
    spendCredit();
    setSaved(true);
  }, [photoUri, saved, addTryOnPhoto, garmentId, garmentName, spendCredit]);

  const handleShare = useCallback(async () => {
    if (!photoUri) return;
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert('Sharing unavailable', 'Sharing is not available on this platform.');
        return;
      }
      await Sharing.shareAsync(photoUri, { mimeType: 'image/jpeg', dialogTitle: 'Share your look' });
    } catch {
      Alert.alert('Error', 'Could not share this photo.');
    }
  }, [photoUri]);

  if (!photoUri) {
    return (
      <View style={styles.center}>
        <Text style={styles.missingText}>No photo to show</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.closeButton} onPress={() => router.back()} activeOpacity={0.8}>
        <X size={24} weight="bold" color="#fff" />
      </TouchableOpacity>

      <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="contain" />

      {garmentName ? (
        <View style={styles.garmentBadge}>
          <CheckCircle size={16} weight="fill" color={APP_COLORS.success} />
          <Text style={styles.garmentBadgeText}>{garmentName}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionPrimary} onPress={handleSave} activeOpacity={0.8} disabled={saved}>
          <DownloadSimple size={20} weight="fill" color="#fff" />
          <Text style={styles.actionPrimaryText}>{saved ? 'Saved!' : 'Save'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionSecondary} onPress={handleShare} activeOpacity={0.8}>
          <ShareFat size={20} weight="regular" color={APP_COLORS.primary} />
          <Text style={styles.actionSecondaryText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionSecondary} onPress={() => router.back()} activeOpacity={0.8}>
          <ArrowClockwise size={20} weight="regular" color={APP_COLORS.primary} />
          <Text style={styles.actionSecondaryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: APP_COLORS.background, alignItems: 'center', justifyContent: 'center', gap: 16 },
  missingText: { fontSize: 16, color: '#6b5e68' },
  backButton: { backgroundColor: APP_COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  backButtonText: { color: '#fff', fontWeight: '700' },
  closeButton: {
    position: 'absolute', top: 52, right: 20, zIndex: 10,
    width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center',
  },
  photo: { flex: 1, width: '100%' },
  garmentBadge: {
    position: 'absolute', bottom: 128, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 22,
  },
  garmentBadgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  actions: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 20, paddingBottom: 44, paddingTop: 14,
  },
  actionPrimary: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 16, backgroundColor: APP_COLORS.primary,
  },
  actionPrimaryText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  actionSecondary: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: APP_COLORS.primary,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  actionSecondaryText: { fontSize: 14, fontWeight: '700', color: APP_COLORS.primary },
});
