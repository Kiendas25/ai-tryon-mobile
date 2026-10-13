'use client';

import { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, SafeAreaView } from 'react-native';
import * as Sharing from 'expo-sharing';
import { useTryOnHistory } from '@/hooks/useGarments';
import { Images, ShareFat, Trash } from 'phosphor-react-native';
import { APP_COLORS } from '@/constants';

export default function HistoryScreen() {
  const { tryonPhotos, removeTryOnPhoto } = useTryOnHistory();

  const handleShare = useCallback(async (uri: string) => {
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        Alert.alert('Sharing unavailable', 'Sharing is not available on this platform.');
        return;
      }
      await Sharing.shareAsync(uri, { mimeType: 'image/jpeg' });
    } catch {
      Alert.alert('Error', 'Could not share this photo.');
    }
  }, []);

  const handleDelete = useCallback((id: string) => {
    Alert.alert('Delete photo', 'Remove this try-on from your history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeTryOnPhoto(id) },
    ]);
  }, [removeTryOnPhoto]);

  if (tryonPhotos.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.screenTitle}>History</Text>
        </View>
        <View style={styles.emptyState}>
          <Images size={52} weight="regular" color="#d4a8c4" />
          <Text style={styles.emptyTitle}>No try-ons yet</Text>
          <Text style={styles.emptySubtitle}>
            Capture your first look in the Camera tab
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>History</Text>
        <Text style={styles.itemCount}>{tryonPhotos.length} looks</Text>
      </View>
      <FlatList
        data={tryonPhotos}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.rowGap}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.photoCard}>
            <Image source={{ uri: item.photoUri }} style={styles.photo} resizeMode="cover" />
            <View style={styles.photoOverlay}>
              <View style={styles.photoActions}>
                <TouchableOpacity onPress={() => handleShare(item.photoUri)} style={styles.photoActionButton}>
                  <ShareFat size={16} weight="regular" color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.photoActionButton}>
                  <Trash size={16} weight="regular" color="#fff" />
                </TouchableOpacity>
              </View>
              {item.garmentName ? (
                <Text style={styles.photoLabel} numberOfLines={1}>{item.garmentName}</Text>
              ) : null}
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: APP_COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
  screenTitle: { fontSize: 27, fontWeight: '800', color: '#1f1a1d' },
  itemCount: { fontSize: 13, color: '#6b5e68', marginTop: 3 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#1f1a1d' },
  emptySubtitle: { fontSize: 14, color: '#6b5e68' },
  grid: { paddingHorizontal: 16, paddingBottom: 130 },
  rowGap: { gap: 12, marginBottom: 12 },
  photoCard: {
    flex: 1, borderRadius: 16, overflow: 'hidden', position: 'relative',
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 10, elevation: 3,
  },
  photo: { width: '100%', aspectRatio: 0.75 },
  photoOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.45)', paddingTop: 20, paddingBottom: 8, paddingHorizontal: 10,
  },
  photoActions: { position: 'absolute', top: -34, right: 8, flexDirection: 'row', gap: 6 },
  photoActionButton: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  photoLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
