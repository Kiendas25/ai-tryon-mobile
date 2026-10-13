'use client';

import { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Modal, ScrollView } from 'react-native';
import { X, Check, CoatHanger, Sparkle } from 'phosphor-react-native';
import { Garment } from '@/types/garment';
import { GARMENT_CATEGORIES, APP_COLORS } from '@/constants';

interface GarmentSelectorProps {
  visible: boolean;
  onClose: () => void;
  garments: Garment[];
  selectedGarment: Garment | null;
  onSelect: (garment: Garment) => void;
}

export function GarmentSelector({ visible, onClose, garments, selectedGarment, onSelect }: GarmentSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showSelected, setShowSelected] = useState<string | null>(null);

  const filtered = activeCategory === 'all'
    ? garments
    : garments.filter(g => g.category === activeCategory);

  const handleSelect = (g: Garment) => {
    onSelect(g);
    setShowSelected(g.id);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} onPress={onClose} activeOpacity={1}>
        <View />
      </TouchableOpacity>
      <View style={styles.container}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Choose a garment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={22} weight="bold" color="#6b5e68" />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryTabs}>
          <TouchableOpacity
            style={[styles.categoryTab, activeCategory === 'all' && styles.categoryTabActive]}
            onPress={() => setActiveCategory('all')}
          >
            <Sparkle size={16} color={activeCategory === 'all' ? '#fff' : APP_COLORS.primary} weight="fill" />
            <Text style={[styles.categoryLabel, activeCategory === 'all' && styles.categoryLabelActive]}>All</Text>
          </TouchableOpacity>
          {GARMENT_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryTab, activeCategory === cat.id && styles.categoryTabActive]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
              <Text style={[styles.categoryLabel, activeCategory === cat.id && styles.categoryLabelActive]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <CoatHanger size={44} weight="regular" color="#6b5e68" />
            <Text style={styles.emptyText}>Nothing here yet</Text>
            <Text style={styles.emptySubtext}>Digitize some clothes in the Digitize tab</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.garmentCard,
                  selectedGarment?.id === item.id && styles.garmentCardSelected,
                  showSelected === item.id && styles.garmentCardSelected,
                ]}
                onPress={() => handleSelect(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardImageContainer}>
                  {item.thumbnailUrl ? (
                    <Image source={{ uri: item.thumbnailUrl }} style={styles.cardImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.cardPlaceholder}>
                      <Text style={styles.cardPlaceholderEmoji}>
                        {GARMENT_CATEGORIES.find(c => c.id === item.category)?.emoji || '👗'}
                      </Text>
                    </View>
                  )}
                  {selectedGarment?.id === item.id && (
                    <View style={styles.checkOverlay}>
                      <Check size={22} weight="bold" color="#fff" />
                    </View>
                  )}
                </View>
                <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
              </TouchableOpacity>
            )}
            numColumns={3}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  container: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fffafc',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 24,
  },
  handle: { width: 40, height: 5, borderRadius: 2.5, backgroundColor: '#f3e5eb', alignSelf: 'center', marginTop: 12 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: '#f3e5eb',
  },
  title: { fontSize: 19, fontWeight: '800', color: '#1f1a1d' },
  closeButton: { padding: 8 },
  categoryTabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  categoryTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#f3e5eb',
  },
  categoryTabActive: { backgroundColor: APP_COLORS.primary, borderColor: APP_COLORS.primary },
  categoryEmoji: { fontSize: 14 },
  categoryLabel: { fontSize: 13, fontWeight: '600', color: '#6b5e68' },
  categoryLabelActive: { color: '#fff' },
  emptyState: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#1f1a1d' },
  emptySubtext: { fontSize: 13, color: '#6b5e68' },
  grid: { paddingHorizontal: 16, paddingBottom: 24, columnGap: 10, rowGap: 12 },
  garmentCard: {
    width: 96, borderRadius: 12, backgroundColor: '#fff', overflow: 'hidden',
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
  },
  garmentCardSelected: { borderWidth: 2, borderColor: APP_COLORS.primary },
  cardImageContainer: { position: 'relative', width: '100%', aspectRatio: 1 },
  cardImage: { width: '100%', height: '100%' },
  cardPlaceholder: {
    width: '100%', height: '100%', backgroundColor: '#f3e5eb',
    alignItems: 'center', justifyContent: 'center',
  },
  cardPlaceholderEmoji: { fontSize: 30 },
  checkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(236,72,153,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  cardName: {
    fontSize: 11, fontWeight: '600', color: '#1f1a1d',
    paddingHorizontal: 6, paddingVertical: 8, textAlign: 'center',
  },
});
