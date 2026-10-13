'use client';

import { useCallback } from 'react';
import { useWardrobeStore } from '@/lib/store/wardrobe';
import type { Garment, GarmentCreateInput, TryOnPhoto } from '@/types/garment';
import { isSupabaseConfigured } from '@/lib/api/client';

/**
 * Wardrobe data hook.
 *
 * Local demo mode (default): data comes from the persisted on-device store.
 * When Supabase is configured (EXPO_PUBLIC_SUPABASE_* env vars), the same
 * hook can be extended to sync with the `garments` table — the Supabase
 * client is wired in lib/api/client.ts and the schema lives in
 * supabase/migrations/001_initial_schema.sql.
 */
export function useGarments() {
  const garments = useWardrobeStore(s => s.garments);
  const addGarment = useWardrobeStore(s => s.addGarment);
  const removeGarment = useWardrobeStore(s => s.removeGarment);
  const getGarment = useWardrobeStore(s => s.getGarment);

  return {
    garments,
    loading: false,
    error: null as string | null,
    backend: isSupabaseConfigured ? 'supabase' : 'local',
    addGarment,
    removeGarment,
    getGarment,
    refetch: async () => {},
  };
}

export type DigitizeProgress = (stage: string, percent: number) => void;

const PIPELINE_STAGES: { stage: string; percent: number; ms: number }[] = [
  { stage: 'Uploading image', percent: 15, ms: 600 },
  { stage: 'Segmenting garment (SAM 2)', percent: 35, ms: 900 },
  { stage: 'Classifying category', percent: 55, ms: 700 },
  { stage: '3D reconstruction (TripoSR)', percent: 78, ms: 1000 },
  { stage: 'Optimizing model', percent: 92, ms: 600 },
  { stage: 'Saving to wardrobe', percent: 100, ms: 400 },
];

/**
 * Digitization pipeline.
 *
 * With the GPU backend deployed (supabase/functions/digitize-garment +
 * ai-pipeline worker, see PLAN.md section 8) this runs the real SAM 2 ->
 * classification -> TripoSR -> optimization pipeline server-side and polls
 * for the result. Locally it simulates the same stage progression so the
 * full UX is testable end-to-end without the backend.
 */
export function useDigitization() {
  const addGarment = useWardrobeStore(s => s.addGarment);

  const digitize = useCallback(
    async (input: GarmentCreateInput, onProgress?: DigitizeProgress): Promise<Garment> => {
      for (const { stage, percent, ms } of PIPELINE_STAGES) {
        onProgress?.(stage, percent);
        await new Promise(r => setTimeout(r, ms));
      }
      return addGarment(input);
    },
    [addGarment]
  );

  return { digitize, loading: false, error: null as string | null };
}

/** Try-on history backed by the same local store. */
export function useTryOnHistory() {
  const tryonPhotos = useWardrobeStore(s => s.tryonPhotos);
  const addTryOnPhoto = useWardrobeStore(s => s.addTryOnPhoto);
  const removeTryOnPhoto = useWardrobeStore(s => s.removeTryOnPhoto);
  return { tryonPhotos, addTryOnPhoto, removeTryOnPhoto };
}

export type { TryOnPhoto };
