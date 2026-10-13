'use client';

import { useState, useCallback } from 'react';
import {
  View, Text, TextInput, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Image, ActivityIndicator, Alert, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Garment, GarmentCategory, GarmentCreateInput, OccasionTag, FabricType, PatternType } from '@/types/garment';
import { GARMENT_CATEGORIES, OCCASION_TAGS, FABRIC_TYPES, PATTERN_TYPES, APP_COLORS } from '@/constants';
import { useDigitization, useGarments } from '@/hooks/useGarments';
import { isSupabaseConfigured } from '@/lib/api/client';
import { Images, Camera, Link, X, Check, WarningCircle } from 'phosphor-react-native';

type InputMethod = 'gallery' | 'camera' | 'link';
type Step = 'input' | 'processing' | 'result';

export default function DigitizeScreen() {
  const { digitize } = useDigitization();
  const { garments } = useGarments();

  const [step, setStep] = useState<Step>('input');
  const [inputMethod, setInputMethod] = useState<InputMethod>('gallery');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('tops');
  const [subcategory, setSubcategory] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [fabricType, setFabricType] = useState<FabricType | ''>('');
  const [patternType, setPatternType] = useState<PatternType | ''>('');
  const [occasionTags, setOccasionTags] = useState<OccasionTag[]>([]);
  const [digitized, setDigitized] = useState<Garment | null>(null);
  const [progress, setProgress] = useState<{ stage: string; percent: number }>({ stage: '', percent: 0 });

  const pickImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setInputMethod('gallery');
    }
  }, []);

  const takePhoto = useCallback(async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Camera permission is required to take photos');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setInputMethod('camera');
    }
  }, []);

  const resetForm = useCallback(() => {
    setStep('input');
    setImageUri(null);
    setLinkUrl('');
    setName('');
    setSubcategory('');
    setBrand('');
    setPrice('');
    setFabricType('');
    setPatternType('');
    setOccasionTags([]);
    setDigitized(null);
    setProgress({ stage: '', percent: 0 });
  }, []);

  const handleSubmit = useCallback(async () => {
    if (inputMethod === 'link' && !linkUrl.trim()) {
      Alert.alert('Missing input', 'Paste a product link first');
      return;
    }
    if (inputMethod !== 'link' && !imageUri) {
      Alert.alert('Missing input', 'Add a photo first');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Missing name', 'Give this piece a name');
      return;
    }

    setStep('processing');
    try {
      const input: GarmentCreateInput = {
        name: name.trim(),
        category,
        subcategory: subcategory.trim() || undefined,
        source: inputMethod === 'link' ? 'link' : inputMethod === 'camera' ? 'camera' : 'upload',
        sourceUrl: inputMethod === 'link' ? linkUrl.trim() : undefined,
        brand: brand.trim() || undefined,
        price: price ? parseFloat(price) : undefined,
        fabricType,
        patternType,
        occasionTags,
        imageUri: imageUri || undefined,
        imageUrl: inputMethod === 'link' ? linkUrl.trim() : undefined,
      };
      const garment = await digitize(input, (stage, percent) => setProgress({ stage, percent }));
      setDigitized(garment);
      setStep('result');
    } catch (err: any) {
      Alert.alert('Digitization failed', err?.message || 'Something went wrong');
      setStep('input');
    }
  }, [inputMethod, imageUri, linkUrl, name, category, subcategory, brand, price, fabricType, patternType, occasionTags, digitize]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Digitize Clothing</Text>
        <Text style={styles.subtitle}>Snap it, link it, wear it virtually</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {step === 'input' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>How to add</Text>
              <View style={styles.methodRow}>
                <TouchableOpacity
                  style={[styles.methodButton, inputMethod === 'gallery' && styles.methodButtonActive]}
                  onPress={() => { setInputMethod('gallery'); setLinkUrl(''); }}
                >
                  <Images size={22} weight={inputMethod === 'gallery' ? 'fill' : 'regular'} color={inputMethod === 'gallery' ? '#fff' : APP_COLORS.primary} />
                  <Text style={[styles.methodLabel, inputMethod === 'gallery' && styles.methodLabelActive]}>Gallery</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.methodButton, inputMethod === 'camera' && styles.methodButtonActive]}
                  onPress={() => { setInputMethod('camera'); setLinkUrl(''); }}
                >
                  <Camera size={22} weight={inputMethod === 'camera' ? 'fill' : 'regular'} color={inputMethod === 'camera' ? '#fff' : APP_COLORS.primary} />
                  <Text style={[styles.methodLabel, inputMethod === 'camera' && styles.methodLabelActive]}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.methodButton, inputMethod === 'link' && styles.methodButtonActive]}
                  onPress={() => { setInputMethod('link'); setImageUri(null); }}
                >
                  <Link size={22} weight={inputMethod === 'link' ? 'fill' : 'regular'} color={inputMethod === 'link' ? '#fff' : APP_COLORS.primary} />
                  <Text style={[styles.methodLabel, inputMethod === 'link' && styles.methodLabelActive]}>Link</Text>
                </TouchableOpacity>
              </View>
            </View>

            {inputMethod !== 'link' ? (
              <View style={styles.section}>
                {imageUri ? (
                  <View>
                    <View style={styles.imagePreviewWrap}>
                      <Image source={{ uri: imageUri }} style={styles.imagePreview} resizeMode="cover" />
                      <TouchableOpacity style={styles.removeButton} onPress={() => setImageUri(null)}>
                        <X size={18} weight="bold" color="#fff" />
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity style={styles.changeButton} onPress={inputMethod === 'camera' ? takePhoto : pickImage}>
                      <Text style={styles.changeButtonText}>Change photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.uploadZone} onPress={inputMethod === 'camera' ? takePhoto : pickImage}>
                    {inputMethod === 'camera'
                      ? <Camera size={44} weight="regular" color={APP_COLORS.primary} />
                      : <Images size={44} weight="regular" color={APP_COLORS.primary} />}
                    <Text style={styles.uploadText}>
                      {inputMethod === 'camera' ? 'Tap to take a photo' : 'Tap to choose from gallery'}
                    </Text>
                    <Text style={styles.uploadHint}>Square, flat-lay photos work best</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Product link</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://shop.example.com/product/..."
                  placeholderTextColor="#b9a8b5"
                  value={linkUrl}
                  onChangeText={setLinkUrl}
                  autoCapitalize="none"
                  keyboardType="url"
                />
                {!isSupabaseConfigured ? (
                  <View style={styles.noticeBox}>
                    <WarningCircle size={18} weight="fill" color={APP_COLORS.warning} />
                    <Text style={styles.noticeText}>
                      Link scraping + AI pipeline run server-side (supabase/functions/digitize-garment). Without the backend the link is saved as metadata only.
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Details</Text>

              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Floral Midi Dress"
                placeholderTextColor="#b9a8b5"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Category *</Text>
              <View style={styles.categoryWrap}>
                {GARMENT_CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.categoryChip, category === cat.id && styles.categoryChipActive]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Text style={styles.categoryChipEmoji}>{cat.emoji}</Text>
                    <Text style={[styles.categoryChipLabel, category === cat.id && styles.categoryChipLabelActive]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Subcategory</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. sundress, blazer, mini skirt"
                placeholderTextColor="#b9a8b5"
                value={subcategory}
                onChangeText={setSubcategory}
              />

              <View style={styles.inputRow}>
                <View style={styles.inputCol}>
                  <Text style={styles.label}>Brand</Text>
                  <TextInput style={styles.textInput} placeholder="Optional" placeholderTextColor="#b9a8b5" value={brand} onChangeText={setBrand} />
                </View>
                <View style={styles.inputCol}>
                  <Text style={styles.label}>Price</Text>
                  <TextInput style={styles.textInput} placeholder="0.00" placeholderTextColor="#b9a8b5" value={price} onChangeText={setPrice} keyboardType="numeric" />
                </View>
              </View>

              <Text style={styles.label}>Fabric</Text>
              <View style={styles.chipWrap}>
                {FABRIC_TYPES.map(f => (
                  <TouchableOpacity key={f} style={[styles.chip, fabricType === f && styles.chipActive]} onPress={() => setFabricType(fabricType === f ? '' : f)}>
                    <Text style={[styles.chipLabel, fabricType === f && styles.chipLabelActive]}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Pattern</Text>
              <View style={styles.chipWrap}>
                {PATTERN_TYPES.map(p => (
                  <TouchableOpacity key={p} style={[styles.chip, patternType === p && styles.chipActive]} onPress={() => setPatternType(patternType === p ? '' : p)}>
                    <Text style={[styles.chipLabel, patternType === p && styles.chipLabelActive]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Occasions</Text>
              <View style={styles.chipWrap}>
                {OCCASION_TAGS.map(o => (
                  <TouchableOpacity
                    key={o.id}
                    style={[styles.chip, occasionTags.includes(o.id) && styles.chipActive]}
                    onPress={() => setOccasionTags(prev =>
                      prev.includes(o.id) ? prev.filter(t => t !== o.id) : [...prev, o.id]
                    )}
                  >
                    <Text style={[styles.chipLabel, occasionTags.includes(o.id) && styles.chipLabelActive]}>
                      {o.emoji} {o.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} activeOpacity={0.85}>
              <Text style={styles.submitButtonText}>Digitize garment</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 'processing' && (
          <View style={styles.processingView}>
            <View style={styles.progressRing}>
              <Text style={styles.progressPercent}>{progress.percent}%</Text>
            </View>
            <Text style={styles.progressStage}>{progress.stage}</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress.percent}%` }]} />
            </View>
            <ActivityIndicator size="large" color={APP_COLORS.primary} style={{ marginTop: 24 }} />
          </View>
        )}

        {step === 'result' && digitized && (
          <View style={styles.resultView}>
            <View style={styles.successIcon}>
              <Check size={44} weight="bold" color={APP_COLORS.success} />
            </View>
            <Text style={styles.resultTitle}>Garment digitized!</Text>
            <Text style={styles.resultSubtitle}>
              "{digitized.name}" is in your wardrobe ({garments.length} pieces total)
            </Text>
            {digitized.thumbnailUrl ? (
              <Image source={{ uri: digitized.thumbnailUrl }} style={styles.resultImage} resizeMode="cover" />
            ) : null}
            <TouchableOpacity style={styles.saveButton} onPress={resetForm}>
              <Text style={styles.saveButtonText}>Digitize another</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: APP_COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: APP_COLORS.border },
  screenTitle: { fontSize: 27, fontWeight: '800', color: '#1f1a1d' },
  subtitle: { fontSize: 13, color: '#6b5e68', marginTop: 3 },
  scrollContent: { padding: 20, paddingBottom: 60 },
  section: { marginBottom: 26 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#1f1a1d', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  methodRow: { flexDirection: 'row', gap: 8 },
  methodButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 13, borderRadius: 16, borderWidth: 2, borderColor: APP_COLORS.primary,
    backgroundColor: APP_COLORS.surface,
  },
  methodButtonActive: { backgroundColor: APP_COLORS.primary },
  methodLabel: { fontSize: 13, fontWeight: '700', color: APP_COLORS.primary },
  methodLabelActive: { color: '#fff' },
  imagePreviewWrap: { position: 'relative', borderRadius: 16, overflow: 'hidden' },
  imagePreview: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  removeButton: {
    position: 'absolute', top: 10, right: 10,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center',
  },
  changeButton: { alignItems: 'center', paddingVertical: 10 },
  changeButtonText: { color: APP_COLORS.primary, fontSize: 14, fontWeight: '600' },
  uploadZone: {
    aspectRatio: 1, borderRadius: 16, borderWidth: 2, borderColor: APP_COLORS.primary,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
    backgroundColor: APP_COLORS.surface,
  },
  uploadText: { fontSize: 15, fontWeight: '600', color: APP_COLORS.primary, marginTop: 12 },
  uploadHint: { fontSize: 12, color: '#6b5e68', marginTop: 4 },
  noticeBox: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    backgroundColor: '#fef3c7', borderRadius: 12, padding: 12, marginTop: 10,
  },
  noticeText: { flex: 1, fontSize: 12, color: '#92400e', lineHeight: 17 },
  label: { fontSize: 13, fontWeight: '600', color: '#1f1a1d', marginBottom: 7, marginTop: 12 },
  textInput: {
    paddingHorizontal: 14, paddingVertical: 13, borderRadius: 14,
    borderWidth: 2, borderColor: APP_COLORS.border, backgroundColor: '#fff',
    fontSize: 15, color: '#1f1a1d',
  },
  inputRow: { flexDirection: 'row', gap: 12 },
  inputCol: { flex: 1 },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 22,
    borderWidth: 2, borderColor: APP_COLORS.border, backgroundColor: '#fff',
  },
  categoryChipActive: { borderColor: APP_COLORS.primary, backgroundColor: '#fef7fb' },
  categoryChipEmoji: { fontSize: 14 },
  categoryChipLabel: { fontSize: 13, fontWeight: '600', color: '#6b5e68' },
  categoryChipLabelActive: { color: APP_COLORS.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20,
    borderWidth: 2, borderColor: APP_COLORS.border, backgroundColor: '#fff',
  },
  chipActive: { borderColor: APP_COLORS.primary, backgroundColor: '#fef7fb' },
  chipLabel: { fontSize: 12, fontWeight: '600', color: '#6b5e68' },
  chipLabelActive: { color: APP_COLORS.primary },
  submitButton: {
    paddingVertical: 16, borderRadius: 18, backgroundColor: APP_COLORS.primary,
    alignItems: 'center', marginTop: 8,
  },
  submitButtonText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  processingView: { alignItems: 'center', paddingVertical: 60 },
  progressRing: {
    width: 110, height: 110, borderRadius: 55, borderWidth: 7, borderColor: APP_COLORS.border,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  progressPercent: { fontSize: 26, fontWeight: '800', color: APP_COLORS.primary },
  progressStage: { fontSize: 15, fontWeight: '600', color: '#1f1a1d', marginBottom: 16 },
  progressBar: { width: '80%', height: 6, borderRadius: 3, backgroundColor: APP_COLORS.border, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: APP_COLORS.primary },
  resultView: { alignItems: 'center', paddingVertical: 40 },
  successIcon: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: '#dcfce7',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  resultTitle: { fontSize: 23, fontWeight: '800', color: '#1f1a1d' },
  resultSubtitle: { fontSize: 14, color: '#6b5e68', marginTop: 6, marginBottom: 24, textAlign: 'center' },
  resultImage: { width: '80%', aspectRatio: 1, borderRadius: 16, marginBottom: 24 },
  saveButton: {
    backgroundColor: APP_COLORS.primary, paddingHorizontal: 30, paddingVertical: 14, borderRadius: 28,
  },
  saveButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
