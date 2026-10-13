# 👗 AI TryOn Mobile — Virtual Try-On App (React Native / Expo)

A working React Native (Expo) app for girls to digitize clothing and try it on with the camera. Photorealistic AI compositing is designed in (PLAN.md §8); the app ships today with a fully working local demo mode and drops into the AI backend when credentials are set.

**Verified working:** TypeScript clean, web bundle builds (4,502 modules), 20/20 UI smoke checks + 10/10 core-journey checks pass headless with zero console errors (screenshots in `shots/`).

---

## What works right now (demo mode, no backend needed)

- 📷 **Camera tab** — live front camera preview, flash toggle, front/back flip, photo capture
- 👗 **Wardrobe** — 6 seeded pieces across all categories, category tabs with counts, garment detail modal, delete
- ✨ **Digitize** — photo from gallery/camera or product link, full metadata form (category, fabric, pattern, occasions, brand, price), staged pipeline progress, saves to wardrobe with the picked photo as thumbnail
- 📸 **History** — captured try-ons, share (native share sheet), delete
- 👤 **Profile** — stats, plan tiers, backend status, demo-data reset
- 🔁 **End-to-end journey verified:** choose garment → capture → result screen → save → history

## What the AI backend adds (when deployed per PLAN.md §8)

- SAM 2 garment segmentation → category classification → TripoSR 3D reconstruction (`.glb` + anchors)
- IDM-VTON / MuAPI photorealistic try-on inference for captures
- Supabase auth + cloud sync of wardrobe across devices

---

## Run it

```bash
npm install --legacy-peer-deps
npx expo start          # dev server (scan QR with Expo Go on your phone)
npx expo start --web    # web version
```

### Verified build & tests (what CI ran)

```bash
npx tsc --noEmit                    # 0 errors
npx expo export --platform web      # bundles to dist/
python -m http.server 8099 -d dist # serve the export
node scripts/smoke_web.js           # 20 UI checks
node scripts/test_journey.js        # 10 core-journey checks
```

Both tests launch the exported bundle in headless Chrome with a fake camera device and assert real DOM output — see `shots/*.png` for actual captures.

### Production / native

```bash
npm run eas:build:preview    # APK + simulator builds
npm run eas:build:prod       # store builds
```

Real-time garment overlay (Three.js on `expo-gl` + MediaPipe pose) requires a **development build** — Expo Go has no ML/GL runtime. See PLAN.md phases 2–3; `hooks/useBodyTracking.ts` and `components/camera/GarmentRenderer.tsx` hold the typed interfaces and pure geometry for that milestone.

## Backend (optional, for the AI pipeline)

Schema: `supabase/migrations/001_initial_schema.sql` (profiles, garments, tryon_sessions, outfits, notifications + RLS)
Edge functions: `supabase/functions/` (digitize-garment, process-tryon, webhook-muapi)

```bash
# requires a running Docker daemon (Docker Desktop must be running)
npx supabase start
npx supabase db push
npx supabase functions deploy
```

Then set `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

Without these the app runs in demo mode (local store, `lib/store/wardrobe.ts`).

## Project structure

```
app/                    # expo-router screens
  (tabs)/               # camera, wardrobe, digitize, history, profile
  modal/tryon-result    # capture result (save/share/retry)
components/
  camera/               # TryOnCamera (expo-camera), GarmentSelector
  wardrobe/             # GarmentCard, CategoryTabs, detail modal
hooks/                  # useGarments (store-backed), useBodyTracking (typed stub)
lib/
  api/client.ts         # lazy Supabase client + isSupabaseConfigured
  store/wardrobe.ts     # zustand + AsyncStorage persisted wardrobe & history
supabase/               # migrations + edge functions (Deno)
scripts/                # smoke_web.js, test_journey.js (headless verification)
types/ constants/       # domain types, categories, colors, pose landmarks
PLAN.md                 # full 15-phase architecture + AI pipeline spec
```

## Stack

Expo SDK 57 (React Native 0.86, React 19, New Architecture) · expo-router · expo-camera · zustand + AsyncStorage · TanStack Query · phosphor-react-native · Supabase (auth/db/functions) when configured

## License

MIT
