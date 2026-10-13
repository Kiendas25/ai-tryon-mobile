import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const muApiKey = Deno.env.get('MU_API_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface TryOnRequest {
  userId: string;
  garmentIds: string[];
  userPhotoUrl: string;
  settings: {
    quality: 'preview' | 'hd' | '4k';
    lighting: 'auto' | 'studio' | 'golden-hour' | 'neon' | 'soft';
    background: 'camera' | 'blur' | 'solid' | 'gradient' | 'location';
    showWatermark: boolean;
  };
  action?: 'create' | 'status';
  sessionId?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body: TryOnRequest = await req.json();
    const { action = 'create', ...params } = body;

    if (action === 'status') {
      return await handleStatusCheck(params.sessionId!);
    }

    return await handleCreateTryOn(params);
  } catch (error) {
    console.error('Try-on error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleCreateTryOn(params: Omit<TryOnRequest, 'action'>) {
  const { userId, garmentIds, userPhotoUrl, settings } = params;

  // Fetch garment data
  const { data: garments, error: garmentError } = await supabase
    .from('garments')
    .select('*')
    .in('id', garmentIds);

  if (garmentError) throw garmentError;
  if (!garments || garments.length === 0) throw new Error('No garments found');

  // Create session record
  const { data: session, error: sessionError } = await supabase
    .from('tryon_sessions')
    .insert({
      user_id: userId,
      garment_ids: garmentIds,
      user_photo_url: userPhotoUrl,
      settings,
      status: 'processing',
    })
    .select()
    .single();

  if (sessionError) throw sessionError;

  // Trigger async processing
  processTryOnAsync(session.id, garments, userPhotoUrl, settings);

  return new Response(
    JSON.stringify({ session: { ...session, status: 'processing' } }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleStatusCheck(sessionId: string) {
  const { data: session, error } = await supabase
    .from('tryon_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (error) throw error;

  return new Response(
    JSON.stringify({ session }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function processTryOnAsync(
  sessionId: string,
  garments: any[],
  userPhotoUrl: string,
  settings: any
) {
  try {
    // Step 1: Body pose estimation on user photo
    await updateProgress(sessionId, 'Analyzing pose', 20);
    const poseResult = await callPoseEstimationAPI(userPhotoUrl);

    // Step 2: For each garment, run try-on inference
    const results = [];
    for (let i = 0; i < garments.length; i++) {
      const garment = garments[i];
      await updateProgress(sessionId, `Fitting ${garment.name}`, 30 + (i * 40 / garments.length));
      
      const tryOnResult = await callTryOnAPI({
        userPhotoUrl,
        garmentGlbUrl: garment.glb_url,
        poseLandmarks: poseResult.landmarks,
        settings,
      });
      
      results.push(tryOnResult);
    }

    // Step 3: Composite multiple garments if needed
    await updateProgress(sessionId, 'Compositing result', 85);
    let finalResultUrl = results[0].resultUrl;
    if (results.length > 1) {
      finalResultUrl = await callCompositeAPI(results.map(r => r.resultUrl), poseResult.landmarks);
    }

    // Step 4: Post-process (color grading, watermark)
    await updateProgress(sessionId, 'Final touches', 95);
    const processedUrl = await callPostProcessAPI(finalResultUrl, settings);

    // Step 5: Upload result and update session
    const { data: uploadData } = await supabase.storage
      .from('tryon-results')
      .upload(`${sessionId}/result.jpg`, await fetch(processedUrl).then(r => r.blob()));

    const { data: urlData } = supabase.storage
      .from('tryon-results')
      .getPublicUrl(uploadData.path);

    await supabase
      .from('tryon_sessions')
      .update({
        result_photo_url: urlData.publicUrl,
        pose_data: poseResult,
        status: 'completed',
      })
      .eq('id', sessionId);

    console.log(`Try-on session ${sessionId} completed`);
  } catch (error) {
    console.error(`Try-on session ${sessionId} failed:`, error);
    
    await supabase
      .from('tryon_sessions')
      .update({
        status: 'failed',
        error: error.message,
      })
      .eq('id', sessionId);
  }
}

async function updateProgress(sessionId: string, stage: string, percent: number) {
  console.log(`[${sessionId}] ${stage} - ${percent}%`);
}

async function callPoseEstimationAPI(imageUrl: string) {
  const response = await fetch(`${Deno.env.get('POSE_API')}/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl }),
  });
  
  if (!response.ok) throw new Error('Pose estimation failed');
  return response.json();
}

async function callTryOnAPI(params: {
  userPhotoUrl: string;
  garmentGlbUrl: string;
  poseLandmarks: any[];
  settings: any;
}) {
  // Call MuAPI or self-hosted try-on model (IDM-VTON, CatVTON, etc.)
  const response = await fetch(`${Deno.env.get('TRYON_API')}/tryon`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  
  if (!response.ok) throw new Error('Try-on inference failed');
  return response.json();
}

async function callCompositeAPI(resultUrls: string[], landmarks: any[]) {
  const response = await fetch(`${Deno.env.get('COMPOSITE_API')}/composite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resultUrls, landmarks }),
  });
  
  if (!response.ok) throw new Error('Compositing failed');
  return response.json();
}

async function callPostProcessAPI(imageUrl: string, settings: any) {
  const response = await fetch(`${Deno.env.get('POSTPROCESS_API')}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageUrl, settings }),
  });
  
  if (!response.ok) throw new Error('Post-processing failed');
  return response.json();
}