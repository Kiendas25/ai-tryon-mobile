import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface MuApiWebhookPayload {
  id: string;
  status: 'completed' | 'failed';
  result_url?: string;
  error?: string;
  metadata?: {
    garment_id?: string;
    session_id?: string;
    type: 'digitize' | 'tryon';
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const payload: MuApiWebhookPayload = await req.json();
    console.log('MuAPI webhook received:', payload);

    const { metadata } = payload;

    if (metadata?.type === 'digitize' && metadata.garment_id) {
      await handleDigitizeCallback(metadata.garment_id, payload);
    } else if (metadata?.type === 'tryon' && metadata.session_id) {
      await handleTryOnCallback(metadata.session_id, payload);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleDigitizeCallback(garmentId: string, payload: MuApiWebhookPayload) {
  if (payload.status === 'completed' && payload.result_url) {
    // Download and process the result
    const result = await processDigitizeResult(payload.result_url);
    
    await supabase
      .from('garments')
      .update({
        glb_url: result.glbUrl,
        glb_url_low: result.glbUrlLow,
        glb_url_med: result.glbUrlMed,
        thumbnail_url: result.thumbnailUrl,
        anchors: result.anchors,
        morph_targets: result.morphTargets,
        bounds: result.bounds,
        dominant_colors: result.dominantColors,
        pattern_type: result.patternType,
        fabric_type: result.fabricType,
        status: 'completed',
      })
      .eq('id', garmentId);

    // Trigger notification
    await supabase
      .from('notifications')
      .insert({
        user_id: (await supabase.from('garments').select('user_id').eq('id', garmentId).single()).data?.user_id,
        type: 'garment_ready',
        title: 'Garment ready!',
        body: 'Your digitized garment is ready to try on.',
        data: { garmentId },
      });
  } else {
    await supabase
      .from('garments')
      .update({
        status: 'failed',
        error: payload.error || 'Digitization failed',
      })
      .eq('id', garmentId);
  }
}

async function handleTryOnCallback(sessionId: string, payload: MuApiWebhookPayload) {
  if (payload.status === 'completed' && payload.result_url) {
    // Download and upload result
    const blob = await fetch(payload.result_url).then(r => r.blob());
    
    const { data: uploadData } = await supabase.storage
      .from('tryon-results')
      .upload(`${sessionId}/result.jpg`, blob);

    const { data: urlData } = supabase.storage
      .from('tryon-results')
      .getPublicUrl(uploadData.path);

    await supabase
      .from('tryon_sessions')
      .update({
        result_photo_url: urlData.publicUrl,
        status: 'completed',
      })
      .eq('id', sessionId);

    // Trigger notification
    const { data: session } = await supabase
      .from('tryon_sessions')
      .select('user_id')
      .eq('id', sessionId)
      .single();

    await supabase
      .from('notifications')
      .insert({
        user_id: session?.user_id,
        type: 'tryon_ready',
        title: 'Try-on ready!',
        body: 'Your virtual try-on is ready to view.',
        data: { sessionId },
      });
  } else {
    await supabase
      .from('tryon_sessions')
      .update({
        status: 'failed',
        error: payload.error || 'Try-on failed',
      })
      .eq('id', sessionId);
  }
}

async function processDigitizeResult(resultUrl: string) {
  // Download the GLB and process it
  // In production, this would involve:
  // 1. Download GLB from MuAPI
  // 2. Optimize (Draco, meshopt)
  // 3. Generate LODs
  // 4. Upload to Supabase Storage
  // 5. Generate thumbnail
  // 6. Extract metadata
  
  // For now, return mock data structure
  return {
    glbUrl: resultUrl,
    glbUrlLow: resultUrl.replace('.glb', '_low.glb'),
    glbUrlMed: resultUrl.replace('.glb', '_med.glb'),
    thumbnailUrl: resultUrl.replace('.glb', '_thumb.jpg'),
    anchors: {},
    morphTargets: [],
    bounds: { min: [0,0,0], max: [1,1,1], size: [1,1,1] },
    dominantColors: ['#ec4899', '#fff'],
    patternType: 'solid',
    fabricType: 'cotton',
  };
}