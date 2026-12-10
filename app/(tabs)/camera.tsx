'use client';

import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { TryOnCamera, CapturedPhoto } from '@/components/camera/CameraView';
import { GarmentSelector } from '@/components/camera/GarmentSelector';
import { Garment } from '@/types/garment';
import { useGarments } from '@/hooks/useGarments';
import { useAppStore } from '@/components/Providers';
import { setLastCapture } from '@/lib/store/lastCapture';
import { Sparkle, PlusCircle, CheckCircle } from 'phosphor-react-native';
import { APP_COLORS } from '@/constants';

export default function CameraScreen() {
  const router = useRouter();
  const { garmentId: garmentIdParam } = useLocalSearchParams<{ garmentId?: string }>();
  const { credits } = useAppStore();
  const { garments, getGarment } = useGarments();
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);
  const [showSelector, setShowSelector] = useState(false);

  // Wardrobe "Try it on" navigates here with a garmentId param.
  useEffect(() => {
    if (garmentIdParam) {
      const g = getGarment(garmentIdParam);
      if (g) setSelectedGarment(g);
    }
  }, [garmentIdParam, getGarment]);

  const handleCapture = useCallback(
    (photo: CapturedPhoto) => {
      setLastCapture({ photoUri: photo.uri, garmentId: selectedGarment?.id || '' });
      router.push('/modal/tryon-result');
    },
    [router, selectedGarment]
  );

  const handleGarmentSelect = useCallback((g: Garment) => {
    setSelectedGarment(g);
  }, []);

  return (
    <View style={styles.container}>
      <TryOnCamera onCapture={handleCapture} />

      {/* Top bar */}
      <View style={styles.topBar} pointerEvents="box-none">
        <View style={styles.creditsBadge}>
          <Sparkle size={14} weight="fill" color="#fff" />
          <Text style={styles.creditsText}>{credits}</Text>
        </View>
      </View>

      {/* Garment chip / selector trigger */}
      <View style={styles.garmentTray} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.garmentChip}
          onPress={() => setShowSelector(true)}
          activeOpacity={0.8}
        >
          {selectedGarment ? (
            <>
              <CheckCircle size={20} weight="fill" color={APP_COLORS.success} />
              <Text style={styles.garmentChipText} numberOfLines={1}>
                {selectedGarment.name}
              </Text>
              <Text style={styles.garmentChipChange}>change</Text>
            </>
          ) : (
            <>
              <PlusCircle size={20} weight="regular" color={APP_COLORS.primary} />
              <Text style={[styles.garmentChipText, { color: APP_COLORS.primary }]}>
                Choose a garment
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <GarmentSelector
        visible={showSelector}
        onClose={() => setShowSelector(false)}
        garments={garments}
        selectedGarment={selectedGarment}
        onSelect={handleGarmentSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    alignItems: 'flex-end', paddingHorizontal: 20, paddingTop: 56,
  },
  creditsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  creditsText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  garmentTray: {
    position: 'absolute', bottom: 132, left: 0, right: 0,
    alignItems: 'center',
  },
  garmentChip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 18, paddingVertical: 12, borderRadius: 26,
    maxWidth: '85%',
  },
  garmentChipText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  garmentChipChange: { fontSize: 12, color: '#f9a8d4', fontWeight: '600' },
});
