'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Garment, GarmentCreateInput, TryOnPhoto, BoundingBox, GarmentAnchors, GarmentStatus, MorphTarget } from '@/types/garment';

function uid(): string {
  return 'g_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function nowIso(): string {
  return new Date().toISOString();
}

const DEMO_USER = 'demo-user';

function seedGarments(): Garment[] {
  const base: {
    userId: string;
    glbUrl: string;
    anchors: GarmentAnchors;
    morphTargets: MorphTarget[];
    bounds: BoundingBox;
    status: GarmentStatus;
  } = {
    userId: DEMO_USER,
    glbUrl: '',
    anchors: {},
    morphTargets: [],
    bounds: { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] },
    status: 'completed',
  };
  const t = (offsetDays: number) =>
    new Date(Date.now() - offsetDays * 86400000).toISOString();
  return [
    {
      ...base,
      id: 'seed-1', name: 'Cherry Blossom Blouse', category: 'tops', subcategory: 'blouse',
      dominantColors: ['#f9a8d4', '#fff'], patternType: 'floral', fabricType: 'silk',
      source: 'upload', tags: ['favorite', 'spring'], occasionTags: ['date', 'work'],
      brand: 'Demo Boutique', price: 49.9, createdAt: t(6), updatedAt: t(6),
    },
    {
      ...base,
      id: 'seed-2', name: 'High-Waist Mom Jeans', category: 'bottoms', subcategory: 'jeans',
      dominantColors: ['#3b6ea5'], patternType: 'solid', fabricType: 'denim',
      source: 'upload', tags: ['everyday'], occasionTags: ['casual'],
      brand: 'Denim Lab', price: 79, createdAt: t(5), updatedAt: t(5),
    },
    {
      ...base,
      id: 'seed-3', name: 'Sunset Midi Dress', category: 'dresses', subcategory: 'midi-dress',
      dominantColors: ['#ff6b6b', '#ffd93d'], patternType: 'abstract', fabricType: 'chiffon',
      source: 'upload', tags: ['summer'], occasionTags: ['date', 'wedding'],
      brand: 'Soleil', price: 119, createdAt: t(4), updatedAt: t(4),
    },
    {
      ...base,
      id: 'seed-4', name: 'Cream Knit Cardigan', category: 'outerwear', subcategory: 'cardigan',
      dominantColors: ['#f5e6d3'], patternType: 'solid', fabricType: 'knit',
      source: 'upload', tags: ['cozy'], occasionTags: ['casual', 'travel'],
      brand: 'Softstitch', price: 65, createdAt: t(3), updatedAt: t(3),
    },
    {
      ...base,
      id: 'seed-5', name: 'Blush Platform Sneakers', category: 'shoes', subcategory: 'platforms',
      dominantColors: ['#fbcfe8', '#fff'], patternType: 'solid', fabricType: 'synthetic',
      source: 'upload', tags: ['comfy'], occasionTags: ['casual', 'travel'],
      brand: 'StepUp', price: 89, createdAt: t(2), updatedAt: t(2),
    },
    {
      ...base,
      id: 'seed-6', name: 'Mini Shoulder Bag', category: 'accessories', subcategory: 'bag',
      dominantColors: ['#a855f7'], patternType: 'solid', fabricType: 'leather',
      source: 'upload', tags: ['going-out'], occasionTags: ['party', 'date'],
      brand: 'Luna Milano', price: 59, createdAt: t(1), updatedAt: t(1),
    },
  ];
}

interface WardrobeState {
  garments: Garment[];
  tryonPhotos: TryOnPhoto[];
  addGarment: (input: GarmentCreateInput) => Garment;
  removeGarment: (id: string) => void;
  getGarment: (id: string) => Garment | undefined;
  addTryOnPhoto: (photo: TryOnPhoto) => void;
  removeTryOnPhoto: (id: string) => void;
  resetDemoData: () => void;
}

export const useWardrobeStore = create<WardrobeState>()(
  persist(
    (set, get) => ({
      garments: seedGarments(),
      tryonPhotos: [],

      addGarment: (input) => {
        const garment: Garment = {
          id: uid(),
          userId: DEMO_USER,
          name: input.name,
          category: input.category,
          subcategory: input.subcategory,
          glbUrl: '',
          thumbnailUrl: input.imageUri || input.imageUrl || undefined,
          anchors: {},
          morphTargets: [],
          bounds: { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] },
          dominantColors: [],
          patternType: input.patternType || '',
          fabricType: input.fabricType || '',
          source: input.source,
          sourceUrl: input.sourceUrl,
          brand: input.brand,
          price: input.price,
          tags: input.tags || [],
          occasionTags: input.occasionTags || [],
          status: 'completed',
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        set({ garments: [garment, ...get().garments] });
        return garment;
      },

      removeGarment: (id) => set({ garments: get().garments.filter(g => g.id !== id) }),

      getGarment: (id) => get().garments.find(g => g.id === id),

      addTryOnPhoto: (photo) => set({ tryonPhotos: [photo, ...get().tryonPhotos] }),

      removeTryOnPhoto: (id) => set({ tryonPhotos: get().tryonPhotos.filter(p => p.id !== id) }),

      resetDemoData: () => set({ garments: seedGarments(), tryonPhotos: [] }),
    }),
    {
      name: 'ai-tryon-wardrobe',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
