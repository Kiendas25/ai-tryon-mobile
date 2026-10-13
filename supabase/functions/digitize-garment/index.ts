import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const muApiKey = Deno.env.get('MU_API_KEY')!;
const muApiEndpoint = Deno.env.get('MU_API_ENDPOINT') || 'https://api.muapi.ai/v1';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface DigitizeRequest {
  userId: string;
  imageUrl: string;
  name: string;
  category: string;
  subcategory?: string;
  brand?: string;
  price?: number;
  tags?: string[];
  occasionTags?: string[];
  action?: 'create' | 'status';
  garmentId?: string;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body: DigitizeRequest = await req.json();
    const { action = 'create', ...params } = body;

    if (action === 'status') {
      return await handleStatusCheck(params.garmentId!);
    }

    return await handleCreateGarment(params);
  } catch (error) {
    console.error('Digitize error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleCreateGarment(params: Omit<DigitizeRequest, 'action'>) {
  const { userId, imageUrl, name, category, subcategory, brand, price, tags, occasionTags } = params;

  // 1. Create garment record with processing status
  const { data: garment, error: createError } = await supabase
    .from('garments')
    .insert({
      user_id: userId,
      name,
      category,
      subcategory,
      source: 'upload',
      source_url: imageUrl,
      brand,
      price,
      tags: tags || [],
      occasion_tags: occasionTags || [],
      glb_url: '',
      glb_url_low: '',
      glb_url_med: '',
      thumbnail_url: '',
      anchors: {},
      morph_targets: [],
      bounds: { min: [0,0,0], max: [0,0,0], size: [0,0,0] },
      dominant_colors: [],
      pattern_type: '',
      fabric_type: '',
      status: 'processing',
    })
    .select()
    .single();

  if (createError) throw createError;

  // 2. Trigger async AI pipeline (fire and forget)
  // In production, this would call a worker queue (Redis/BullMQ) or directly call the AI API
  processGarmentAsync(garment.id, imageUrl, category);

  // 3. Return immediately with processing status
  return new Response(
    JSON.stringify({ garment: { ...garment, status: 'processing' } }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleStatusCheck(garmentId: string) {
  const { data: garment, error } = await supabase
    .from('garments')
    .select('*')
    .eq('id', garmentId)
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ garment }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Async processing function (in production, this would be a separate worker)
async function processGarmentAsync(garmentId: string, imageUrl: string, category: string) {
  try {
    // Step 1: Segmentation (SAM 2)
    await updateProgress(garmentId, 'Segmenting garment', 30);
    const segmentationResult = await callSegmentationAPI(imageUrl);
    
    // Step 2: Category classification
    await updateProgress(garmentId, 'Classifying category', 40);
    const classificationResult = await callClassificationAPI(imageUrl, segmentationResult.maskUrl);
    
    // Step 3: 3D Reconstruction (TripoSR / Gaussian Splatting)
    await updateProgress(garmentId, '3D reconstruction', 60);
    const reconstructionResult = await callReconstructionAPI(imageUrl, segmentationResult.maskUrl);
    
    // Step 4: Optimization (Draco compression, LOD generation)
    await updateProgress(garmentId, 'Optimizing model', 80);
    const optimizationResult = await callOptimizationAPI(reconstructionResult.glbUrl);
    
    // Step 5: Generate thumbnail
    await updateProgress(garmentId, 'Generating preview', 90);
    const thumbnailUrl = await generateThumbnail(optimizationResult.glbUrl);
    
    // Step 6: Extract metadata (colors, fabric, pattern)
    await updateProgress(garmentId, 'Analyzing details', 95);
    const metadata = await extractMetadata(imageUrl, segmentationResult.maskUrl);
    
    // Step 7: Update garment record with results
    await supabase
      .from('garments')
      .update({
        glb_url: optimizationResult.glbUrl,
        glb_url_low: optimizationResult.glbUrlLow,
        glb_url_med: optimizationResult.glbUrlMed,
        thumbnail_url: thumbnailUrl,
        anchors: generateAnchors(category),
        morph_targets: generateMorphTargets(category),
        bounds: optimizationResult.bounds,
        dominant_colors: metadata.dominantColors,
        pattern_type: metadata.patternType,
        fabric_type: metadata.fabricType,
        status: 'completed',
      })
      .eq('id', garmentId);

    console.log(`Garment ${garmentId} digitization completed`);
  } catch (error) {
    console.error(`Garment ${garmentId} digitization failed:`, error);
    
    await supabase
      .from('garments')
      .update({
        status: 'failed',
        error: error.message,
      })
      .eq('id', garmentId);
  }
}

async function updateProgress(garmentId: string, stage: string, percent: number) {
  // Could store progress in a separate table or broadcast via Realtime
  console.log(`[${garmentId}] ${stage} - ${percent}%`);
}

async function callSegmentationAPI(imageUrl: string) {
  // Call SAM 2 segmentation service
  // This would be your deployed segmentation endpoint
  const response = await fetch(`${Deno.env.get('SEGMENTATION_API')}/segment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl }),
  });
  
  if (!response.ok) throw new Error('Segmentation failed');
  return response.json();
}

async function callClassificationAPI(imageUrl: string, maskUrl: string) {
  const response = await fetch(`${Deno.env.get('CLASSIFICATION_API')}/classify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl, maskUrl }),
  });
  
  if (!response.ok) throw new Error('Classification failed');
  return response.json();
}

async function callReconstructionAPI(imageUrl: string, maskUrl: string) {
  const response = await fetch(`${Deno.env.get('RECONSTRUCTION_API')}/reconstruct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl, maskUrl }),
  });
  
  if (!response.ok) throw new Error('Reconstruction failed');
  return response.json();
}

async function callOptimizationAPI(glbUrl: string) {
  const response = await fetch(`${Deno.env.get('OPTIMIZATION_API')}/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ glbUrl }),
  });
  
  if (!response.ok) throw new Error('Optimization failed');
  return response.json();
}

async function generateThumbnail(glbUrl: string): Promise<string> {
  // Render thumbnail from GLB using headless Three.js or Blender
  const response = await fetch(`${Deno.env.get('RENDER_API')}/thumbnail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ glbUrl }),
  });
  
  if (!response.ok) throw new Error('Thumbnail generation failed');
  const { thumbnailUrl } = await response.json();
  return thumbnailUrl;
}

async function extractMetadata(imageUrl: string, maskUrl: string) {
  const response = await fetch(`${Deno.env.get('METADATA_API')}/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl, maskUrl }),
  });
  
  if (!response.ok) throw new Error('Metadata extraction failed');
  return response.json();
}

function generateAnchors(category: string) {
  // Category-specific anchor points for garment fitting
  const anchors: Record<string, any> = {
    tops: {
      shoulderLeft: [0.2, 0.15],
      shoulderRight: [0.8, 0.15],
      neckCenter: [0.5, 0.1],
      waistLeft: [0.25, 0.6],
      waistRight: [0.75, 0.6],
      hipLeft: [0.3, 0.9],
      hipRight: [0.7, 0.9],
      sleeveLeft: [0.1, 0.3],
      sleeveRight: [0.9, 0.3],
      cuffLeft: [0.1, 0.7],
      cuffRight: [0.9, 0.7],
    },
    bottoms: {
      waistLeft: [0.3, 0.1],
      waistRight: [0.7, 0.1],
      hipLeft: [0.25, 0.3],
      hipRight: [0.75, 0.3],
      kneeLeft: [0.3, 0.6],
      kneeRight: [0.7, 0.6],
      hemLeft: [0.35, 0.95],
      hemRight: [0.65, 0.95],
    },
    dresses: {
      shoulderLeft: [0.2, 0.1],
      shoulderRight: [0.8, 0.1],
      neckCenter: [0.5, 0.05],
      waistLeft: [0.3, 0.4],
      waistRight: [0.7, 0.4],
      hipLeft: [0.25, 0.55],
      hipRight: [0.75, 0.55],
      kneeLeft: [0.3, 0.75],
      kneeRight: [0.7, 0.75],
      hemLeft: [0.35, 0.95],
      hemRight: [0.65, 0.95],
    },
    outerwear: {
      shoulderLeft: [0.15, 0.1],
      shoulderRight: [0.85, 0.1],
      neckCenter: [0.5, 0.05],
      waistLeft: [0.25, 0.55],
      waistRight: [0.75, 0.55],
      hipLeft: [0.2, 0.85],
      hipRight: [0.8, 0.85],
      sleeveLeft: [0.05, 0.25],
      sleeveRight: [0.95, 0.25],
      cuffLeft: [0.05, 0.7],
      cuffRight: [0.95, 0.7],
    },
    shoes: {
      ankleLeft: [0.4, 0.1],
      ankleRight: [0.6, 0.1],
      heelLeft: [0.4, 0.9],
      heelRight: [0.6, 0.9],
      toeLeft: [0.4, 0.05],
      toeRight: [0.6, 0.05],
    },
    accessories: {
      // Varies by accessory type
    },
  };
  
  return anchors[category] || anchors.tops;
}

function generateMorphTargets(category: string) {
  // Size morph targets for different body sizes
  return [
    { name: 'XS', scale: [0.85, 0.85, 0.85] },
    { name: 'S', scale: [0.92, 0.92, 0.92] },
    { name: 'M', scale: [1.0, 1.0, 1.0] },
    { name: 'L', scale: [1.08, 1.08, 1.08] },
    { name: 'XL', scale: [1.16, 1.16, 1.16] },
    { name: 'XXL', scale: [1.25, 1.25, 1.25] },
  ];
}