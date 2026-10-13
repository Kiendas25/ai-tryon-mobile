export type GarmentCategory =
  | 'tops'
  | 'bottoms'
  | 'dresses'
  | 'outerwear'
  | 'shoes'
  | 'accessories';

export type GarmentSubcategory = string;

export type OccasionTag =
  | 'casual' | 'date' | 'party' | 'work' | 'beach'
  | 'gym' | 'formal' | 'wedding' | 'festival' | 'travel';

export type FabricType =
  | 'cotton' | 'silk' | 'denim' | 'knit' | 'chiffon'
  | 'leather' | 'wool' | 'synthetic' | 'linen' | 'velvet' | 'lace' | 'mesh';

export type PatternType =
  | 'solid' | 'stripe' | 'floral' | 'plaid' | 'polka' | 'abstract' | 'geometric' | 'animal';

export type GarmentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface GarmentAnchors {
  [key: string]: [number, number] | undefined;
}

export interface MorphTarget {
  name: string;
  scale: [number, number, number];
}

export interface BoundingBox {
  min: [number, number, number];
  max: [number, number, number];
  size: [number, number, number];
}

export interface Garment {
  id: string;
  userId: string;
  name: string;
  category: GarmentCategory;
  subcategory?: GarmentSubcategory;

  glbUrl: string;
  glbUrlLow?: string;
  glbUrlMed?: string;
  thumbnailUrl?: string;

  anchors: GarmentAnchors;
  morphTargets: MorphTarget[];
  bounds: BoundingBox;

  dominantColors: string[];
  patternType: PatternType | '';
  fabricType: FabricType | '';

  source: 'upload' | 'link' | 'camera';
  sourceUrl?: string;
  brand?: string;
  price?: number;
  tags: string[];
  occasionTags: OccasionTag[];

  status: GarmentStatus;

  createdAt: string;
  updatedAt: string;
}

export interface GarmentCreateInput {
  name: string;
  category: GarmentCategory;
  subcategory?: GarmentSubcategory;
  source: 'upload' | 'link' | 'camera';
  sourceUrl?: string;
  brand?: string;
  price?: number;
  tags?: string[];
  occasionTags?: OccasionTag[];
  fabricType?: FabricType | '';
  patternType?: PatternType | '';
  imageUri?: string;
  imageUrl?: string;
}

export interface TryOnPhoto {
  id: string;
  garmentId?: string;
  garmentName?: string;
  photoUri: string;
  createdAt: string;
}
