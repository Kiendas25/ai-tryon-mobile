-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'premium')),
  credits INTEGER DEFAULT 50,
  daily_tryons_used INTEGER DEFAULT 0,
  daily_tryons_reset_at TIMESTAMPTZ DEFAULT NOW(),
  body_measurements JSONB DEFAULT '{}',
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Garments table
CREATE TABLE IF NOT EXISTS public.garments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories')),
  subcategory TEXT,
  source TEXT NOT NULL CHECK (source IN ('upload', 'link', 'camera')),
  source_url TEXT,
  brand TEXT,
  price NUMERIC(10, 2),
  tags TEXT[] DEFAULT '{}',
  occasion_tags TEXT[] DEFAULT '{}',
  
  -- 3D Asset URLs
  glb_url TEXT,
  glb_url_low TEXT,
  glb_url_med TEXT,
  thumbnail_url TEXT,
  
  -- Fit metadata
  anchors JSONB DEFAULT '{}',
  morph_targets JSONB DEFAULT '[]',
  bounds JSONB DEFAULT '{}',
  
  -- Visual metadata
  dominant_colors TEXT[] DEFAULT '{}',
  pattern_type TEXT CHECK (pattern_type IN ('solid', 'stripe', 'floral', 'plaid', 'polka', 'abstract', 'geometric', 'animal')),
  fabric_type TEXT CHECK (fabric_type IN ('cotton', 'silk', 'denim', 'knit', 'chiffon', 'leather', 'wool', 'synthetic', 'linen', 'velvet', 'lace', 'mesh')),
  
  -- Processing status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Try-on sessions table
CREATE TABLE IF NOT EXISTS public.tryon_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  garment_ids UUID[] NOT NULL,
  user_photo_url TEXT NOT NULL,
  result_photo_url TEXT,
  result_video_url TEXT,
  settings JSONB DEFAULT '{}',
  pose_data JSONB DEFAULT '{}',
  status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed')),
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Outfits table (saved combinations)
CREATE TABLE IF NOT EXISTS public.outfits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  garment_ids UUID[] NOT NULL,
  cover_url TEXT,
  occasion_tags TEXT[] DEFAULT '{}',
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  data JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.garments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tryon_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Garments policies
CREATE POLICY "Users can view own garments" ON public.garments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own garments" ON public.garments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own garments" ON public.garments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own garments" ON public.garments
  FOR DELETE USING (auth.uid() = user_id);

-- Try-on sessions policies
CREATE POLICY "Users can view own sessions" ON public.tryon_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions" ON public.tryon_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions" ON public.tryon_sessions
  FOR UPDATE USING (auth.uid() = user_id);

-- Outfits policies
CREATE POLICY "Users can view own outfits" ON public.outfits
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own outfits" ON public.outfits
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own outfits" ON public.outfits
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own outfits" ON public.outfits
  FOR DELETE USING (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_garments_user_id ON public.garments(user_id);
CREATE INDEX IF NOT EXISTS idx_garments_category ON public.garments(category);
CREATE INDEX IF NOT EXISTS idx_garments_status ON public.garments(status);
CREATE INDEX IF NOT EXISTS idx_tryon_sessions_user_id ON public.tryon_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_tryon_sessions_status ON public.tryon_sessions(status);
CREATE INDEX IF NOT EXISTS idx_outfits_user_id ON public.outfits(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_garments_updated_at
  BEFORE UPDATE ON public.garments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_tryon_sessions_updated_at
  BEFORE UPDATE ON public.tryon_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_outfits_updated_at
  BEFORE UPDATE ON public.outfits
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Storage buckets (created via Supabase dashboard or CLI)
-- INSERT INTO storage.buckets (id, name, public) VALUES
--   ('garment-assets', 'garment-assets', false),
--   ('tryon-results', 'tryon-results', true),
--   ('thumbnails', 'thumbnails', true);