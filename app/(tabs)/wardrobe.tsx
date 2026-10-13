'use client';

import { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Garment, GarmentCategory } from '@/types/garment';
import { useGarments } from '@/hooks/useGarments';
import { CategoryTabs, GarmentCard, EmptyState, AddGarmentFAB, GarmentDetailModal } from '@/components/wardrobe/WardrobeComponents';
import { GARMENT_CATEGORIES, APP_COLORS } from '@/constants';

export default function WardrobeScreen() {
  const router = useRouter();
  const { garments, removeGarment, backend } = useGarments();
  const [activeCategory, setActiveCategory] = useState<GarmentCategory>('tops');
  const [selectedGarment, setSelectedGarment] = useState<Garment | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const filteredGarments = useMemo(
    () => garments.filter(g => g.category === activeCategory),
    [garments, activeCategory]
  );

  const counts = useMemo(() => {
    const acc = {} as Partial<Record<GarmentCategory, number>>;
    for (const cat of GARMENT_CATEGORIES) {
      acc[cat.id] = garments.filter(g => g.category === cat.id).length;
    }
    return acc;
  }, [garments]);

  const handleGarmentPress = useCallback((garment: Garment) => {
    setSelectedGarment(garment);
    setModalVisible(true);
  }, []);

  const handleTryOn = useCallback((garment: Garment) => {
    router.push({ pathname: '/camera', params: { garmentId: garment.id } });
  }, [router]);

  const handleDelete = useCallback((garment: Garment) => {
    Alert.alert(
      'Delete garment',
      `Delete "${garment.name}" from your wardrobe?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeGarment(garment.id),
        },
      ]
    );
  }, [removeGarment]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>My Wardrobe</Text>
        <Text style={styles.itemCount}>
          {garments.length} pieces {backend === 'local' ? '• saved on device' : '• synced'}
        </Text>
      </View>

      <CategoryTabs
        activeCategory={activeCategory}
        onChange={setActiveCategory}
        counts={counts}
      />

      {filteredGarments.length === 0 ? (
        <EmptyState category={activeCategory} onAdd={() => router.push('/digitize')} />
      ) : (
        <FlatList
          data={filteredGarments}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <GarmentCard garment={item} onPress={handleGarmentPress} />
          )}
          numColumns={2}
          columnWrapperStyle={styles.rowGap}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        />
      )}

      <AddGarmentFAB onPress={() => router.push('/digitize')} />

      <GarmentDetailModal
        garment={selectedGarment}
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onTryOn={handleTryOn}
        onDelete={handleDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: APP_COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
  screenTitle: { fontSize: 27, fontWeight: '800', color: '#1f1a1d' },
  itemCount: { fontSize: 13, color: '#6b5e68', marginTop: 3 },
  grid: { paddingHorizontal: 16, paddingBottom: 130 },
  rowGap: { gap: 12, marginBottom: 12 },
});
