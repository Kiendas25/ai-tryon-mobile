import type { GarmentCategory, OccasionTag, FabricType, PatternType } from '@/types/garment';

export interface CategoryDef {
  id: GarmentCategory;
  label: string;
  icon: 'TShirt' | 'Pants' | 'Dress' | 'CoatHanger' | 'Sneaker' | 'Handbag';
  emoji: string;
}

export const GARMENT_CATEGORIES: CategoryDef[] = [
  { id: 'tops', label: 'Tops', icon: 'TShirt', emoji: '👚' },
  { id: 'bottoms', label: 'Bottoms', icon: 'Pants', emoji: '👖' },
  { id: 'dresses', label: 'Dresses', icon: 'Dress', emoji: '👗' },
  { id: 'outerwear', label: 'Outerwear', icon: 'CoatHanger', emoji: '🧥' },
  { id: 'shoes', label: 'Shoes', icon: 'Sneaker', emoji: '👠' },
  { id: 'accessories', label: 'Accessories', icon: 'Handbag', emoji: '👜' },
];

export const OCCASION_TAGS: { id: OccasionTag; label: string; emoji: string }[] = [
  { id: 'casual', label: 'Casual', emoji: '☕' },
  { id: 'date', label: 'Date Night', emoji: '💕' },
  { id: 'party', label: 'Party', emoji: '🎉' },
  { id: 'work', label: 'Work', emoji: '💼' },
  { id: 'beach', label: 'Beach', emoji: '🏖️' },
  { id: 'gym', label: 'Gym', emoji: '💪' },
  { id: 'formal', label: 'Formal', emoji: '🍸' },
  { id: 'wedding', label: 'Wedding', emoji: '👰' },
  { id: 'festival', label: 'Festival', emoji: '🎪' },
  { id: 'travel', label: 'Travel', emoji: '✈️' },
];

export const FABRIC_TYPES: FabricType[] = [
  'cotton', 'silk', 'denim', 'knit', 'chiffon',
  'leather', 'wool', 'synthetic', 'linen', 'velvet', 'lace', 'mesh',
];

export const PATTERN_TYPES: PatternType[] = [
  'solid', 'stripe', 'floral', 'plaid', 'polka', 'abstract', 'geometric', 'animal',
];

export const SUBSCRIPTION_TIERS = {
  free: { name: 'Free', price: 0, tryOnsPerDay: 5, maxGarments: 20 },
  pro: { name: 'Pro', price: 9.99, tryOnsPerDay: Infinity, maxGarments: 200 },
  premium: { name: 'Premium', price: 19.99, tryOnsPerDay: Infinity, maxGarments: Infinity },
} as const;

export type SubscriptionTier = keyof typeof SUBSCRIPTION_TIERS;

export const APP_COLORS = {
  primary: '#ec4899',
  primaryDark: '#be185d',
  primaryLight: '#f472b6',
  secondary: '#a855f7',
  accent: {
    coral: '#ff6b6b',
    mint: '#a8e6cf',
    gold: '#ffd93d',
    lavender: '#c7ceea',
  },
  surface: '#fffafc',
  background: '#fef7fb',
  text: '#1f1a1d',
  textMuted: '#6b5e68',
  border: '#f3e5eb',
  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
} as const;

// MediaPipe Pose landmark indices (33 landmarks).
// Used by the on-device body tracking pass (PLAN.md Phase 2) to anchor
// garments to the detected skeleton. Requires a development build with the
// MediaPipe runtime; Expo Go does not ship the ML native runtime.
export const BODY_LANDMARKS = {
  NOSE: 0,
  LEFT_EYE_INNER: 1,
  LEFT_EYE: 2,
  LEFT_EYE_OUTER: 3,
  RIGHT_EYE_INNER: 4,
  RIGHT_EYE: 5,
  RIGHT_EYE_OUTER: 6,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_PINKY: 17,
  RIGHT_PINKY: 18,
  LEFT_INDEX: 19,
  RIGHT_INDEX: 20,
  LEFT_THUMB: 21,
  RIGHT_THUMB: 22,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export const GARMENT_ANCHOR_MAP: Record<GarmentCategory, (keyof typeof BODY_LANDMARKS)[]> = {
  tops: ['LEFT_SHOULDER', 'RIGHT_SHOULDER', 'LEFT_HIP', 'RIGHT_HIP', 'LEFT_ELBOW', 'RIGHT_ELBOW', 'LEFT_WRIST', 'RIGHT_WRIST'],
  bottoms: ['LEFT_HIP', 'RIGHT_HIP', 'LEFT_KNEE', 'RIGHT_KNEE', 'LEFT_ANKLE', 'RIGHT_ANKLE'],
  dresses: ['LEFT_SHOULDER', 'RIGHT_SHOULDER', 'LEFT_HIP', 'RIGHT_HIP', 'LEFT_KNEE', 'RIGHT_KNEE', 'LEFT_ANKLE', 'RIGHT_ANKLE'],
  outerwear: ['LEFT_SHOULDER', 'RIGHT_SHOULDER', 'LEFT_HIP', 'RIGHT_HIP', 'LEFT_ELBOW', 'RIGHT_ELBOW', 'LEFT_WRIST', 'RIGHT_WRIST'],
  shoes: ['LEFT_ANKLE', 'RIGHT_ANKLE', 'LEFT_HEEL', 'RIGHT_HEEL', 'LEFT_FOOT_INDEX', 'RIGHT_FOOT_INDEX'],
  accessories: ['LEFT_SHOULDER', 'RIGHT_SHOULDER', 'LEFT_HIP', 'RIGHT_HIP'],
};
