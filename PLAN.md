# 👗 AI Try-On Mobile App — Complete Architecture Plan

**Target:** Native mobile app (iOS/Android) for girls — real-time virtual try-on with photorealistic results
**Stack:** React Native (Expo) + TypeScript + Native Modules + AI Pipeline
**Reference:** Based on `SamurAIGPT/ai-tryon` (Next.js + MuAPI) — adapted for mobile-native real-time camera

---

## 1. HIGH-LEVEL ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│                        MOBILE APP (Expo RN)                      │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  CAMERA      │  │  WARDROBE    │  │  DIGITIZATION        │  │
│  │  VIEW        │  │  MANAGER     │  │  PIPELINE            │  │
│  │  (Real-time) │  │  (Local DB)  │  │  (Upload/Link → 3D)  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │             │
│         └─────────────────┼──────────────────────┘             │
│                           ▼                                    │
│              ┌────────────────────────┐                         │
│              │  TRY-ON ENGINE         │                         │
│              │  (Body Tracking +      │                         │
│              │   Garment Warping +    │                         │
│              │   Real-time Render)    │                         │
│              └───────────┬────────────┘                         │
│                          │                                      │
│         ┌────────────────┼────────────────┐                    │
│         ▼                ▼                ▼                    │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐               │
│  │  PHOTO     │  │  VIDEO     │  │  SHARE/    │               │
│  │  CAPTURE   │  │  RECORD    │  │  EXPORT    │               │
│  └────────────┘  └────────────┘  └────────────┘               │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND / AI SERVICES                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  MUAPI /     │  │  CLOTHING    │  │  BODY POSE           │  │
│  │  SELF-HOSTED │  │  SEGMENTATION│  │  ESTIMATION          │  │
│  │  TRY-ON AI   │  │  (SAM/Mask)  │  │  (MediaPipe/RTMPose) │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  3D GARMENT  │  │  USER DATA   │  │  CDN / STORAGE       │  │
│  │  RECONSTRUCT │  │  (Supabase/  │  │  (Cloudflare R2/     │  │
│  │  (TripoSR/   │  │   Firebase)  │  │   S3)                │  │
│  │   Gaussian)  │  │              │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. CORE FEATURES (Girl-Focused)

### 2.1 Clothing Digitization Pipeline
| Input Method | Processing | Output |
|--------------|------------|--------|
| **Photo Upload** | SAM segmentation → Category classification → 3D reconstruction (TripoSR/Gaussian Splatting) | `.glb` garment asset + metadata |
| **Product Link** | Web scraping (Firecrawl) → Image extraction → Same pipeline | `.glb` garment asset + metadata |
| **Photo of Clothes** (flat lay/hanger) | Background removal → Unwrap → 3D reconstruction | `.glb` garment asset + metadata |

### 2.2 Real-Time Try-On Camera
- **Body Tracking:** MediaPipe Pose (33 landmarks) + MediaPipe Selfie Segmentation
- **Garment Warping:** Thin-plate spline (TPS) + UV mapping onto body mesh
- **Real-time Rendering:** Three.js / React Three Fiber (WebGL) on Expo GLView
- **Lighting Estimation:** Environment map from camera feed for realistic shading
- **Occlusion Handling:** Depth-aware layering (body parts in front/behind garment)

### 2.3 Photorealistic Photo Capture
- High-res capture (4K) with garment composited at native resolution
- Post-process: color grading, skin tone matching, fabric texture preservation
- Save to gallery + in-app wardrobe history

---

## 3. TECH STACK DETAILS

### 3.1 Mobile App (Expo SDK 51+)
```json
{
  "framework": "Expo Router (File-based routing)",
  "language": "TypeScript (strict mode)",
  "state": "Zustand + React Query (TanStack Query)",
  "ui": "NativeWind (Tailwind CSS) + Reanimated 3 + Gesture Handler",
  "camera": "expo-camera (with ML Kit body detection)",
  "gl": "expo-gl + three@latest + @react-three/fiber",
  "db": "WatermelonDB (local-first SQLite) + Supabase sync",
  "auth": "Supabase Auth (email/OAuth)",
  "storage": "Cloudflare R2 (presigned URLs) + Expo FileSystem",
  "notifications": "expo-notifications"
}
```

### 3.2 AI Pipeline (Deployed Separately)
| Component | Technology | Deployment |
|-----------|------------|------------|
| **Try-On Inference** | MuAPI (compatible) OR self-hosted `IDM-VTON` / `CatVTON` | RunPod / Modal / Replicate |
| **Clothing Segmentation** | SAM 2 (Segment Anything Model 2) | Same GPU node |
| **3D Reconstruction** | TripoSR (fast) / Gaussian Splatting (quality) | Same GPU node |
| **Body Pose** | MediaPipe Pose (on-device) + RTMPose (server fallback) | On-device primary |
| **Category Classification** | EfficientNet-B0 fine-tuned on fashion | On-device (TensorFlow Lite) |

### 3.3 Backend Services
```yaml
# Supabase (PostgreSQL + Auth + Realtime + Storage)
database:
  tables:
    - users (id, email, name, avatar_url, created_at)
    - garments (id, user_id, name, category, glb_url, thumbnail_url, metadata_json, created_at)
    - tryon_sessions (id, user_id, garment_id, photo_url, video_url, pose_data_json, created_at)
    - outfits (id, user_id, name, garment_ids[], cover_url)

storage:
  buckets:
    - garment-assets (private, .glb files)
    - tryon-results (public, photos/videos)
    - thumbnails (public, optimized images)

edge_functions:
  - digitize-garment (triggers AI pipeline)
  - process-tryon (high-res composite)
  - webhook-muapi (async callbacks)
```

---

## 4. PROJECT STRUCTURE

```
ai-tryon-mobile/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root layout + providers
│   ├── (auth)/
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Tab navigator
│   │   ├── camera.tsx            # 📷 Real-time try-on camera
│   │   ├── wardrobe.tsx          # 👗 My digitized clothes
│   │   ├── digitize.tsx          # ✨ Add new clothing (upload/link)
│   │   ├── history.tsx           # 📸 Try-on photos/videos
│   │   └── profile.tsx           # 👤 Settings, credits, subscription
│   ├── modal/
│   │   ├── garment-detail.tsx    # Garment 3D preview + actions
│   │   ├── tryon-result.tsx      # Photo capture review
│   │   └── share.tsx             # Share to social
│   └── +not-found.tsx
│
├── components/
│   ├── camera/
│   │   ├── CameraView.tsx        # Main camera with GL overlay
│   │   ├── BodyTracker.tsx       # MediaPipe pose + segmentation
│   │   ├── GarmentRenderer.tsx   # Three.js garment on body mesh
│   │   ├── GarmentSelector.tsx   # Bottom sheet picker
│   │   └── CaptureButton.tsx     # Photo/video capture
│   ├── wardrobe/
│   │   ├── GarmentCard.tsx       # Thumbnail + 3D preview on press
│   │   ├── CategoryTabs.tsx      # Tops, Bottoms, Dresses, Outerwear, Shoes, Accessories
│   │   ├── EmptyState.tsx
│   │   └── AddGarmentFAB.tsx
│   ├── digitize/
│   │   ├── UploadZone.tsx        # Drag-drop / camera capture
│   │   ├── LinkInput.tsx         # Product URL with preview
│   │   ├── ProcessingView.tsx    # Progress steps (segment → 3D → optimize)
│   │   └── ResultPreview.tsx     # 3D viewer + save button
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Modal.tsx
│   │   ├── BottomSheet.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── Toast.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── TabBar.tsx
│       └── SafeAreaView.tsx
│
├── hooks/
│   ├── useCamera.ts              # Camera permissions + frame handling
│   ├── useBodyTracking.ts        # MediaPipe pose landmarks
│   ├── useGarmentRenderer.ts     # Three.js scene management
│   ├── useGarments.ts            # WatermelonDB queries + mutations
│   ├── useDigitization.ts        # Upload → API → poll status
│   ├── useTryOnSession.ts        # Session state + capture
│   └── useAuth.ts                # Supabase auth state
│
├── lib/
│   ├── api/
│   │   ├── client.ts             # Supabase + Edge Functions client
│   │   ├── digitize.ts           # Garment digitization API
│   │   ├── tryon.ts              # High-res try-on API
│   │   └── webhooks.ts           # MuAPI callback handlers
│   ├── three/
│   │   ├── scene.ts              # Three.js scene setup
│   │   ├── garment.ts            # Garment loading + morphing
│   │   ├── bodyMesh.ts           # Body mesh from landmarks
│   │   ├── lighting.ts           # Environment lighting estimation
│   │   └── shaders/
│   │       ├── garment.vert.glsl
│   │       ├── garment.frag.glsl
│   │       └── occlusion.frag.glsl
│   ├── ml/
│   │   ├── mediapipe.ts          # MediaPipe initialization
│   │   ├── segmentation.ts       # Selfie segmentation mask
│   │   └── classification.ts     # Clothing category (TFLite)
│   ├── db/
│   │   ├── schema.ts             # WatermelonDB schema
│   │   ├── migrations.ts
│   │   └── sync.ts               # Supabase sync adapter
│   ├── storage/
│   │   ├── r2.ts                 # Cloudflare R2 presigned URLs
│   │   └── local.ts              # Expo FileSystem cache
│   └── utils/
│       ├── image.ts              # Resize, compress, base64
│       ├── geometry.ts           # TPS warping, UV mapping
│       ├── color.ts              # Skin tone matching, color transfer
│       └── format.ts             # Date, file size, etc.
│
├── constants/
│   ├── categories.ts             # Garment categories + icons
│   ├── colors.ts                 # Theme colors (girly palette)
│   ├── breakpoints.ts
│   └── config.ts                 # API endpoints, limits
│
├── types/
│   ├── garment.ts
│   ├── tryon.ts
│   ├── user.ts
│   └── api.ts
│
├── assets/
│   ├── fonts/                    # Custom fonts (girly/rounded)
│   ├── images/                   # Placeholders, onboarding
│   ├── models/                   # Base body mesh (.glb)
│   └── shaders/
│
├── scripts/
│   ├── build-eas.ts              # EAS Build config
│   ├── deploy-functions.ts       # Supabase Edge Functions deploy
│   └── test-ai-pipeline.ts       # Local AI pipeline test
│
├── supabase/
│   ├── functions/
│   │   ├── digitize-garment/
│   │   ├── process-tryon/
│   │   └── webhook-muapi/
│   ├── migrations/
│   └── config.toml
│
├── ai-pipeline/                  # Separate repo/submodule for GPU workers
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── worker.py                 # Main worker (Redis queue)
│   ├── models/
│   │   ├── sam2/
│   │   ├── triposr/
│   │   ├── idm-vton/
│   │   └── classification.tflite
│   └── api/
│       └── routes.py             # FastAPI endpoints
│
├── .env.example
├── app.json / app.config.ts
├── eas.json
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── metro.config.js
└── README.md
```

---

## 5. DETAILED IMPLEMENTATION PHASES

### Phase 1: Foundation (Week 1)
- [ ] Initialize Expo project with TypeScript, NativeWind, Expo Router
- [ ] Set up Supabase project: Auth, Database, Storage, Edge Functions
- [ ] Configure WatermelonDB schema + Supabase sync
- [ ] Implement authentication flow (login/register/profile)
- [ ] Set up navigation (tabs + modals) with girly theme
- [ ] Create base UI component library

### Phase 2: Camera + Body Tracking (Week 2)
- [ ] Implement `expo-camera` with high-res frame access
- [ ] Integrate MediaPipe Pose (via `mediapipe-react-native` or custom JSI)
- [ ] Implement Selfie Segmentation for body mask
- [ ] Build Three.js scene on `expo-gl` with body mesh from landmarks
- [ ] Test on-device performance (target 30fps on iPhone 13+ / Snapdragon 8 Gen 1+)

### Phase 3: Garment Rendering Engine (Week 2-3)
- [ ] Load `.glb` garments via Three.js GLTFLoader
- [ ] Implement Thin-Plate Spline warping from garment UV → body landmarks
- [ ] Create body mesh from MediaPipe landmarks (Delaunay triangulation)
- [ ] Implement occlusion shader (depth test against body parts)
- [ ] Add lighting estimation from camera feed (spherical harmonics)
- [ ] Category-specific fit logic (tops, bottoms, dresses, outerwear)

### Phase 4: Digitization Pipeline (Week 3)
- [ ] Build upload UI (camera roll + camera capture + URL input)
- [ ] Create Supabase Edge Function: `digitize-garment`
- [ ] Deploy AI worker (Modal/RunPod) with SAM2 + TripoSR + IDM-VTON
- [ ] Implement polling / webhook for async processing
- [ ] 3D preview in app before saving to wardrobe
- [ ] Category auto-detection + manual override

### Phase 5: Real-Time Try-On Polish (Week 4)
- [ ] Smooth garment switching (preload next, crossfade)
- [ ] Physics-based fabric simulation (vertex shaders)
- [ ] Real-time color/pattern adjustment (shader uniforms)
- [ ] Multi-garment layering (top + bottom + outerwear)
- [ ] Body shape personalization (calibration mode)

### Phase 6: Photo Capture + Quality (Week 4)
- [ ] High-res capture (separate from preview stream)
- [ ] Server-side high-quality composite (Edge Function)
- [ ] Color grading pipeline (skin tone preservation)
- [ ] Save to gallery + in-app history
- [ ] Share sheet (Instagram, TikTok, WhatsApp, Save)

### Phase 7: Girl-Focused UX (Week 5)
- [ ] Onboarding flow (body scan calibration)
- [ ] Outfit builder (mix & match saved garments)
- [ ] Occasion tags (Date, Party, Work, Beach, Gym, Casual)
- [ ] Style recommendations (AI-based on wardrobe)
- [ ] Social features: share looks, follow friends, remix outfits
- [ ] Gamification: streak, badges, "Outfit of the Day"

### Phase 8: Monetization + Polish (Week 5-6)
- [ ] Subscription tiers (Free: 5 try-ons/day, Pro: unlimited + HD + video)
- [ ] In-app purchases (premium garment packs, designer collabs)
- [ ] Push notifications (daily outfit inspiration)
- [ ] App Store / Play Store assets + submission
- [ ] Analytics (Amplitude/PostHog) + crash reporting (Sentry)

---

## 6. KEY TECHNICAL CHALLENGES & SOLUTIONS

| Challenge | Solution |
|-----------|----------|
| **Real-time 30fps on mobile** | On-device MediaPipe (no network latency), Three.js on WebGL, precompute garment morph targets |
| **Garment-body alignment** | TPS warping with 33 landmarks + category-specific anchor points; calibration mode for body shape |
| **Occlusion (arms over top, legs over skirt)** | Depth-aware rendering: body mesh depth buffer + garment depth test |
| **Lighting consistency** | Estimate SH coefficients from camera feed; apply to garment PBR material |
| **Fabric realism** | Normal maps from photogrammetry; displacement maps for thick fabrics |
| **3D reconstruction from single image** | TripoSR (0.5s) for speed; Gaussian Splatting (5s) for quality tier |
| **Large garment assets** | GLB compression (Draco + meshopt), CDN with range requests, progressive loading |
| **Battery/thermal** | Adaptive quality: reduce FPS/resolution when thermal state > nominal |

---

## 7. GIRL-FOCUSED DESIGN SPEC

### Color Palette (Tailwind config)
```js
colors: {
  primary: {
    50: '#fdf2f8', 100: '#fce7f3', 200: '#fbcfe8',
    300: '#f9a8d4', 400: '#f472b6', 500: '#ec4899',  // Pink
    600: '#db2777', 700: '#be185d', 800: '#9d174d', 900: '#831843',
  },
  secondary: {
    50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff',
    300: '#d8b4fe', 400: '#c084fc', 500: '#a855f7',  // Purple
    600: '#9333ea', 700: '#7e22ce', 800: '#6b21a8', 900: '#581c87',
  },
  accent: {
    coral: '#ff6b6b',
    mint: '#a8e6cf',
    gold: '#ffd93d',
    lavender: '#c7ceea',
  },
  surface: '#fffafc',
  background: '#fef7fb',
}
```

### Typography
- **Display:** `Nunito` / `Quicksand` (rounded, friendly)
- **Body:** `DM Sans` / `Inter` (readable)
- **Numbers:** `JetBrains Mono` (tabular nums for credits)

### Icon Style
- **Phosphor Icons** (duotone) — soft, approachable
- Custom garment category icons (illustrated)

### Micro-interactions
- Spring animations (Reanimated 3) on all transitions
- Haptic feedback on garment selection, capture
- Confetti on first try-on, streak milestones

---

## 8. AI PIPELINE SPEC (Worker)

### Input: Garment Image(s) + Optional Product Link
### Output: `.glb` + metadata.json

```
digitize-garment(image_url, category_hint?):
  1. DOWNLOAD & PREPROCESS
     - Resize max 1024px, maintain aspect
     - Enhance (Real-ESRGAN optional for low quality)

  2. SEGMENTATION (SAM 2)
     - Prompt: "clothing item" + category hint bbox
     - Output: high-quality mask + bbox

  3. CATEGORY CLASSIFICATION (EfficientNet-B0 TFLite)
     - Classes: top, bottom, dress, outerwear, shoes, accessory, swimwear, lingerie
     - Confidence threshold: 0.7

  4. BACKGROUND REMOVAL
     - Apply SAM mask, fill transparent

  5. 3D RECONSTRUCTION
     - FAST (Free tier): TripoSR → .glb (512^3, ~0.5s)
     - PRO (Paid tier): Gaussian Splatting → .glb (1024^3, ~5s)

  6. UV UNWRAPPING & TEXTURE BAKING
     - XAtlas UV unwrap
     - Bake PBR maps: albedo, normal, roughness, metallic
     - Generate displacement map for fabric thickness

  7. GARMENT NORMALIZATION
     - Scale to standard body units (cm)
     - Define anchor points per category (shoulder, waist, hip, hem)
     - Generate morph targets for sizes XS-XXXL

  8. OPTIMIZATION
     - Draco compression (position + normal + uv)
     - meshopt optimizer
     - Generate LODs (high/med/low poly)

  9. UPLOAD & METADATA
     - Upload to R2 (presigned URL)
     - Save metadata: category, anchors, morph_targets, bounds, colors
     - Return garment_id
```

### Try-On Inference (High-Res Photo)
```
process-tryon(user_photo, garment_id, pose_landmarks):
  1. Load garment GLB + user photo (full res)
  2. Run IDM-VTON / CatVTON with pose conditioning
  3. Post-process: color harmonization, edge refinement
  4. Return 4K result URL
```

---

## 9. DATA MODELS

```typescript
// types/garment.ts
interface Garment {
  id: string;
  userId: string;
  name: string;
  category: GarmentCategory;
  subcategory?: string;  // e.g., "blazer", "mini-skirt", "sundress"
  
  // 3D Asset
  glbUrl: string;
  glbUrlLow?: string;
  glbUrlMed?: string;
  thumbnailUrl: string;
  
  // Fit metadata
  anchors: GarmentAnchors;      // Category-specific keypoints
  morphTargets: MorphTarget[];  // Size variations
  bounds: BoundingBox;          // Normalized dimensions
  
  // Visual
  dominantColors: string[];     // Hex colors for UI
  patternType: 'solid' | 'stripe' | 'floral' | 'plaid' | 'polka' | 'abstract';
  fabricType: 'cotton' | 'silk' | 'denim' | 'knit' | 'chiffon' | 'leather' | 'wool' | 'synthetic';
  
  // Metadata
  source: 'upload' | 'link' | 'camera';
  sourceUrl?: string;
  brand?: string;
  price?: number;
  tags: string[];
  occasionTags: OccasionTag[];
  
  createdAt: Date;
  updatedAt: Date;
}

type GarmentCategory = 
  | 'tops'      // T-shirts, blouses, shirts, crop tops
  | 'bottoms'   // Jeans, skirts, shorts, leggings, trousers
  | 'dresses'   // Mini, midi, maxi, bodycon, flowy
  | 'outerwear' // Jackets, coats, cardigans, blazers
  | 'shoes'     // Sneakers, heels, boots, sandals
  | 'accessories'; // Bags, jewelry, hats, scarves, belts

type OccasionTag = 
  | 'casual' | 'date' | 'party' | 'work' | 'beach' 
  | 'gym' | 'formal' | 'wedding' | 'festival' | 'travel';
```

```typescript
// types/tryon.ts
interface TryOnSession {
  id: string;
  userId: string;
  garmentIds: string[];  // Support multi-garment
  userPhotoUrl: string;  // Original camera frame
  resultPhotoUrl?: string;  // High-res composite
  resultVideoUrl?: string;
  poseData: PoseLandmarks[];  // For video replay
  settings: TryOnSettings;
  status: 'processing' | 'completed' | 'failed';
  createdAt: Date;
}

interface TryOnSettings {
  quality: 'preview' | 'hd' | '4k';
  lighting: 'auto' | 'studio' | 'golden-hour' | 'neon' | 'soft';
  background: 'camera' | 'blur' | 'solid' | 'gradient' | 'location';
  showWatermark: boolean;
}
```

---

## 10. DEPLOYMENT & CI/CD

### EAS Build Configuration (`eas.json`)
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "resourceClass": "m1-medium" },
      "android": { "gradleCommand": ":app:assembleDebug" }
    },
    "preview": {
      "distribution": "internal",
      "ios": { "simulator": false },
      "android": { "buildType": "apk" }
    },
    "production": {
      "ios": { "resourceClass": "m1-large" },
      "android": { "buildType": "app-bundle" }
    }
  },
  "submit": {
    "production": {
      "ios": { "appleId": "xxx", "ascAppId": "xxx" },
      "android": { "serviceAccountKeyPath": "./google-play-key.json" }
    }
  }
}
```

### GitHub Actions (`.github/workflows/`)
- `ci.yml` — TypeScript, ESLint, Prettier, Unit tests
- `deploy-functions.yml` — Supabase Edge Functions on merge to main
- `deploy-ai.yml` — Build & deploy AI worker to Modal/RunPod
- `build-ios.yml` / `build-android.yml` — EAS Build on tags
- `submit.yml` — Auto-submit to stores on release tag

---

## 11. MONETIZATION STRATEGY

| Tier | Price | Try-ons/day | Quality | Video | Garments | Features |
|------|-------|-------------|---------|-------|----------|----------|
| **Free** | $0 | 5 | Preview (720p) | ❌ | 20 | Basic categories, watermark |
| **Pro** | $9.99/mo | Unlimited | HD (1080p) | ✅ 1080p | 200 | No watermark, all categories, outfit builder, AI recommendations |
| **Premium** | $19.99/mo | Unlimited | 4K | ✅ 4K | Unlimited | Designer packs, priority GPU, custom backgrounds, analytics |

**Additional Revenue:**
- Garment packs (designer collabs) — $2.99–$9.99
- One-time HD/4K credits — $0.99 for 10
- Affiliate links to purchase real garments (commission)

---

## 12. PRIVACY & SAFETY (Critical for Girl-Focused App)

- **COPPA/GDPR-K compliance** — Age gate at signup (13+)
- **No body data leaves device** for real-time preview (MediaPipe runs on-device)
- **Photos encrypted** in transit (TLS) + at rest (Supabase encryption)
- **Auto-delete** try-on photos after 30 days (configurable)
- **No social features for <16** — gated by age verification
- **Content moderation** on uploads (Google Vision API / AWS Rekognition)
- **Parental controls** — Screen time limits, purchase approvals

---

## 13. TESTING STRATEGY

| Layer | Tool | Coverage Target |
|-------|------|-----------------|
| Unit | Vitest + React Native Testing Library | 80% |
| Integration | Detox (E2E on simulators) | Critical paths |
| Visual | Chromatic / Percy | UI components |
| Performance | Expo Performance Monitor + Sentry | 30fps P95 |
| AI Pipeline | Custom test suite (golden images) | SSIM > 0.95 |

---

## 14. LAUNCH CHECKLIST

- [ ] App Store: Privacy manifest, ATT description, age rating 12+
- [ ] Play Store: Data safety form, target API 34, 64-bit only
- [ ] TestFlight / Internal Testing: 50+ beta testers (target demographic)
- [ ] Load test AI pipeline (100 concurrent try-ons)
- [ ] Legal: Terms, Privacy, Cookie policy, DMCA agent
- [ ] Support: In-app chat (Intercom), FAQ, email
- [ ] Marketing: Landing page, TikTok/Reels demo videos, influencer kit
- [ ] Analytics: Funnel tracking (install → first try-on → purchase)

---

## 15. NEXT IMMEDIATE ACTIONS

1. **Create Expo project** with this structure
2. **Set up Supabase** project + run migrations
3. **Deploy AI worker** to Modal (free tier for dev)
4. **Build camera + body tracking** prototype (prove 30fps)
5. **Implement garment rendering** with single test garment
6. **End-to-end test:** Upload photo → digitize → try-on → capture

---

**Estimated Timeline:** 6–8 weeks to MVP (TestFlight/Internal)
**Team:** 1 mobile dev + 1 AI/ML eng + 1 backend (can be solo with Modal/RunPod)
**Budget:** ~$200/mo (Supabase Pro + Modal GPU + R2 + EAS)