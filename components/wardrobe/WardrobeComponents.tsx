'use client';

import { View, Text, StyleSheet, TouchableOpacity, Image, Modal, ScrollView } from 'react-native';
import { Trash, Pencil, Camera, Plus, X } from 'phosphor-react-native';
import { Garment, GarmentCategory } from '@/types/garment';
import { GARMENT_CATEGORIES, OCCASION_TAGS, APP_COLORS } from '@/constants';

function categoryInfo(category: GarmentCategory) {
  return GARMENT_CATEGORIES.find(c => c.id === category);
}

interface GarmentCardProps {
  garment: Garment;
  onPress: (garment: Garment) => void;
  onLongPress?: (garment: Garment) => void;
  selected?: boolean;
}

export function GarmentCard({ garment, onPress, onLongPress, selected }: GarmentCardProps) {
  const category = categoryInfo(garment.category);
  return (
    <TouchableOpacity
      style={[styles.card, selected && styles.cardSelected]}
      onPress={() => onPress(garment)}
      onLongPress={() => onLongPress?.(garment)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        {garment.thumbnailUrl ? (
          <Image source={{ uri: garment.thumbnailUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholderImage}>
            <Text style={styles.placeholderEmoji}>{category?.emoji || '👗'}</Text>
          </View>
        )}
        {selected && <View style={styles.selectedOverlay} />}
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{category?.emoji}</Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{garment.name}</Text>
        <View style={styles.meta}>
          {garment.subcategory ? (
            <Text style={styles.subcategory}>{garment.subcategory}</Text>
          ) : null}
          {garment.occasionTags.length > 0 ? (
            <Text style={styles.occasion}>
              {OCCASION_TAGS.find(o => o.id === garment.occasionTags[0])?.emoji} {garment.occasionTags.length > 1 ? `+${garment.occasionTags.length - 1}` : ''}
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

interface CategoryTabsProps {
  activeCategory: GarmentCategory;
  onChange: (category: GarmentCategory) => void;
  counts?: Partial<Record<GarmentCategory, number>>;
}

export function CategoryTabs({ activeCategory, onChange, counts }: CategoryTabsProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryTabsContainer}>
      {GARMENT_CATEGORIES.map(cat => (
        <TouchableOpacity
          key={cat.id}
          style={[styles.categoryTab, activeCategory === cat.id && styles.categoryTabActive]}
          onPress={() => onChange(cat.id)}
        >
          <Text style={styles.categoryTabEmoji}>{cat.emoji}</Text>
          <Text style={[styles.categoryLabel, activeCategory === cat.id && styles.categoryLabelActive]}>
            {cat.label}
          </Text>
          {counts && counts[cat.id] ? (
            <View style={styles.categoryCount}>
              <Text style={styles.categoryCountText}>{counts[cat.id]}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

interface EmptyStateProps {
  category: GarmentCategory;
  onAdd: () => void;
}

export function EmptyState({ category, onAdd }: EmptyStateProps) {
  const catInfo = categoryInfo(category);
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Text style={styles.emptyIconEmoji}>{catInfo?.emoji || '👗'}</Text>
      </View>
      <Text style={styles.emptyTitle}>No {catInfo?.label.toLowerCase()} yet</Text>
      <Text style={styles.emptySubtitle}>
        Digitize your first piece — snap a photo or paste a product link
      </Text>
      <TouchableOpacity style={styles.emptyButton} onPress={onAdd} activeOpacity={0.8}>
        <Plus size={18} weight="bold" color="#fff" />
        <Text style={styles.emptyButtonText}>Add a piece</Text>
      </TouchableOpacity>
    </View>
  );
}

export function AddGarmentFAB({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.fab} onPress={onPress} activeOpacity={0.8}>
      <Plus size={28} weight="bold" color="#fff" />
    </TouchableOpacity>
  );
}

interface GarmentDetailModalProps {
  garment: Garment | null;
  visible: boolean;
  onClose: () => void;
  onTryOn: (garment: Garment) => void;
  onDelete: (garment: Garment) => void;
}

export function GarmentDetailModal({ garment, visible, onClose, onTryOn, onDelete }: GarmentDetailModalProps) {
  if (!garment) return null;
  const category = categoryInfo(garment.category);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
        <View />
      </TouchableOpacity>
      <View style={styles.modalContainer}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderLeft}>
            <Text style={styles.modalHeaderEmoji}>{category?.emoji}</Text>
            <View>
              <Text style={styles.modalTitle}>{garment.name}</Text>
              <Text style={styles.modalSubtitle}>
                {category?.label}{garment.subcategory ? ` • ${garment.subcategory}` : ''}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={22} weight="bold" color="#6b5e68" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
          {garment.thumbnailUrl ? (
            <Image source={{ uri: garment.thumbnailUrl }} style={styles.modalImage} resizeMode="cover" />
          ) : null}

          <View style={styles.modalSection}>
            <Text style={styles.sectionTitle}>Details</Text>
            <View style={styles.detailGrid}>
              {garment.fabricType ? (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Fabric</Text>
                  <Text style={styles.detailValue}>{garment.fabricType}</Text>
                </View>
              ) : null}
              {garment.patternType ? (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Pattern</Text>
                  <Text style={styles.detailValue}>{garment.patternType}</Text>
                </View>
              ) : null}
              {garment.brand ? (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Brand</Text>
                  <Text style={styles.detailValue}>{garment.brand}</Text>
                </View>
              ) : null}
              {garment.price ? (
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Price</Text>
                  <Text style={styles.detailValue}>${garment.price.toFixed(2)}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {garment.occasionTags.length > 0 ? (
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Occasions</Text>
              <View style={styles.tagWrap}>
                {garment.occasionTags.map(tag => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>
                      {OCCASION_TAGS.find(o => o.id === tag)?.emoji} {OCCASION_TAGS.find(o => o.id === tag)?.label || tag}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {garment.tags.length > 0 ? (
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Tags</Text>
              <View style={styles.tagWrap}>
                {garment.tags.map(tag => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {garment.dominantColors.length > 0 ? (
            <View style={styles.modalSection}>
              <Text style={styles.sectionTitle}>Colors</Text>
              <View style={styles.colorPalette}>
                {garment.dominantColors.map((color, i) => (
                  <View key={i} style={[styles.colorSwatch, { backgroundColor: color }]} />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={styles.actionButtonPrimary}
            onPress={() => { onTryOn(garment); onClose(); }}
            activeOpacity={0.8}
          >
            <Camera size={20} weight="fill" color="#fff" />
            <Text style={styles.actionButtonTextPrimary}>Try it on</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButtonDanger}
            onPress={() => { onDelete(garment); onClose(); }}
            activeOpacity={0.8}
          >
            <Trash size={20} weight="regular" color={APP_COLORS.error} />
            <Text style={styles.actionButtonTextDanger}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: 16, backgroundColor: '#fffafc', overflow: 'hidden',
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 3,
  },
  cardSelected: { borderWidth: 2, borderColor: APP_COLORS.primary },
  imageContainer: { position: 'relative', width: '100%', aspectRatio: 1 },
  image: { width: '100%', height: '100%' },
  placeholderImage: {
    width: '100%', height: '100%', backgroundColor: '#f3e5eb',
    alignItems: 'center', justifyContent: 'center',
  },
  placeholderEmoji: { fontSize: 42 },
  selectedOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(236,72,153,0.1)' },
  categoryBadge: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center', justifyContent: 'center',
  },
  categoryBadgeText: { fontSize: 14 },
  info: { padding: 10 },
  name: { fontSize: 14, fontWeight: '700', color: '#1f1a1d' },
  meta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  subcategory: { fontSize: 11, color: APP_COLORS.primary, fontWeight: '600' },
  occasion: { fontSize: 11, color: '#6b5e68' },
  categoryTabsContainer: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 10 },
  categoryTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 24,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#f3e5eb',
  },
  categoryTabActive: { backgroundColor: '#fef7fb', borderColor: APP_COLORS.primary },
  categoryTabEmoji: { fontSize: 15 },
  categoryLabel: { fontSize: 13, fontWeight: '600', color: '#6b5e68' },
  categoryLabelActive: { color: APP_COLORS.primary },
  categoryCount: {
    backgroundColor: '#f3e5eb', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10,
  },
  categoryCountText: { fontSize: 10, fontWeight: '700', color: APP_COLORS.primary },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: '#fef7fb',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  emptyIconEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 21, fontWeight: '800', color: '#1f1a1d', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6b5e68', textAlign: 'center', marginBottom: 24, lineHeight: 21 },
  emptyButton: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: APP_COLORS.primary, paddingHorizontal: 26, paddingVertical: 13, borderRadius: 28,
  },
  emptyButtonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  fab: {
    position: 'absolute', bottom: 110, right: 24,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: APP_COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#ec4899', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 6,
  },
  modalOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fffafc', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHandle: { width: 40, height: 5, borderRadius: 2.5, backgroundColor: '#f3e5eb', alignSelf: 'center', marginTop: 12 },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: '#f3e5eb',
  },
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modalHeaderEmoji: { fontSize: 30 },
  modalTitle: { fontSize: 19, fontWeight: '800', color: '#1f1a1d' },
  modalSubtitle: { fontSize: 13, color: '#6b5e68', marginTop: 2 },
  closeButton: { padding: 8 },
  modalContent: { padding: 20 },
  modalImage: { width: '100%', aspectRatio: 1, borderRadius: 16, marginBottom: 20 },
  modalSection: { marginBottom: 22 },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: '#1f1a1d',
    marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  detailItem: { flexBasis: '45%' },
  detailLabel: { fontSize: 11, color: '#6b5e68', textTransform: 'uppercase', letterSpacing: 0.5 },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1f1a1d', marginTop: 2 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    backgroundColor: '#fef7fb', borderWidth: 1, borderColor: '#f3e5eb',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
  },
  tagText: { fontSize: 12, fontWeight: '600', color: APP_COLORS.primary },
  colorPalette: { flexDirection: 'row', gap: 8 },
  colorSwatch: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#fff',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 2,
  },
  modalActions: {
    flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 34, paddingTop: 8, gap: 12,
  },
  actionButtonPrimary: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 16, backgroundColor: APP_COLORS.primary,
  },
  actionButtonTextPrimary: { fontSize: 15, fontWeight: '700', color: '#fff' },
  actionButtonDanger: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: APP_COLORS.error,
    backgroundColor: '#fffafc',
  },
  actionButtonTextDanger: { fontSize: 15, fontWeight: '700', color: APP_COLORS.error },
});
