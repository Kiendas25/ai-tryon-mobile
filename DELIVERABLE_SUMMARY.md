# DELIVERABLE SUMMARY — verified state

## Status: ✅ WORKING APP (verified by real execution, not claims)

## What was executed and verified

| Check | Result |
|---|---|
| `npx tsc --noEmit` | 0 errors |
| `npx expo export --platform web` | Bundled 4,502 modules → `dist/` |
| `scripts/smoke_web.js` (headless Chrome, fake camera) | **20/20 PASS**, 0 console errors |
| `scripts/test_journey.js` (core user journey) | **10/10 PASS**, 0 console errors |
| Screenshots of real renders | `shots/1..9*.png` |

## Core journey verified (test_journey.js)

1. App opens on Camera tab, live `video` preview present (fake device)
2. "Choose a garment" chip opens selector → 6 seeded pieces listed
3. Selecting "Sunset Midi Dress" updates the camera chip ("Sunset Midi Dress · change")
4. Capture button produces a photo → Try-on result screen opens
5. Result photo rendered (blob/data URL img)
6. Save → "Saved!" → History tab shows "1 looks" with the dress label
7. Zero console/page errors throughout

## UI verified (smoke_web.js)

- Camera, Wardrobe, Digitize, History, Profile — all tabs navigate correctly
- Wardrobe: "My Wardrobe · 6 pieces • saved on device", category tabs (tops/bottoms/dresses/outerwear/shoes/accessories) with counts, category switching filters correctly (Dresses → Sunset Midi Dress, Shoes → Blush Platform Sneakers)
- Digitize: 3 input methods (Gallery/Camera/Link), all form fields, React-controlled name input holds typed state
- Profile: stats cards (Pieces/Try-ons/Plan), plan list, "Demo mode" backend notice
- Theme: pink surfaces #fef7fb/#fffafc + primary #ec4899 confirmed via computed styles

## Known limitations (honest)

- **Photorealistic garment compositing is NOT in this milestone.** Captured photos show the raw camera frame; the AI try-on inference (IDM-VTON / MuAPI, PLAN.md §8) needs the GPU backend + `EXPO_PUBLIC_SUPABASE_*` credentials. The digitize pipeline stages are simulated locally (progress UI is real; SAM2/TripoSR run server-side when configured).
- **Real-time garment overlay** (Three.js on expo-gl + MediaPipe pose) needs a development build — Expo Go has no ML/GL runtime. Typed interfaces + pure geometry are ready in `hooks/useBodyTracking.ts` and `components/camera/GarmentRenderer.tsx`.
- **Local Supabase could not run on this machine**: Docker Desktop fails to start ("Docker Desktop is unable to start" — host issue, not project). Schema (`supabase/migrations/001_initial_schema.sql`) and edge functions are written and ready; run them on any machine with a working Docker.
- Web camera tested with Chrome's fake device; on-device (Expo Go) camera needs a real phone.

## Try it now

The verified web build is being served at **http://127.0.0.1:8099/** (open in any browser).

Or from source:
```bash
npm install --legacy-peer-deps
npx expo start --web     # or scan QR with Expo Go for the native app
```

## Screenshots (real renders)

- `shots/1-camera.png` — camera tab, live preview, garment chip, tab bar
- `shots/2-wardrobe.png` — wardrobe grid, Tops category, seed blouse
- `shots/2b-wardrobe-dresses.png` — Dresses category filter working
- `shots/3b-digitize-filled.png` — digitize form with typed name
- `shots/6-selector.png` — garment selector bottom sheet open
- `shots/7-selected.png` — camera chip after garment selection
- `shots/8-result.png` — try-on result screen with captured photo
- `shots/9-history-saved.png` — history after saving the try-on
