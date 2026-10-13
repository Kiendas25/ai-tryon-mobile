/**
 * Three.js garment renderer (PLAN.md Phase 3).
 *
 * Production design (runs inside a development build, not Expo Go):
 *  1. A GLView (expo-gl) layer sits above the expo-camera preview.
 *  2. A Three.js orthographic scene matches the camera frustum.
 *  3. Garment .glb assets (from the digitization pipeline) load via
 *     GLTFLoader and are warped per-frame with a thin-plate-spline
 *     transform driven by the MediaPipe landmarks (useBodyTracking).
 *  4. A colorWrite=false body mesh writes depth only, giving arm/leg
 *     occlusion over the garment.
 *  5. Spherical-harmonics lighting estimated from the camera feed shades
 *     the garment PBR material so it matches the room.
 *
 * This module intentionally ships as a typed placeholder: expo-gl + the
 * MediaPipe runtime need a development build. The digitization pipeline
 * already outputs the .glb + anchor metadata this renderer consumes
 * (see types/garment.ts: glbUrl, anchors, morphTargets).
 */

import type { Garment, GarmentCategory } from '@/types/garment';
import { GARMENT_ANCHOR_MAP, BODY_LANDMARKS } from '@/constants';
import type { PoseLandmark } from '@/hooks/useBodyTracking';

export interface GarmentRendererConfig {
  garment: Garment;
  category: GarmentCategory;
  landmarks: PoseLandmark[];
}

/** Anchor landmark indices required to fit this garment category. */
export function requiredAnchors(category: GarmentCategory): number[] {
  return GARMENT_ANCHOR_MAP[category].map(name => BODY_LANDMARKS[name]);
}

/**
 * Compute the affine fit (position/scale/rotation) of a garment relative to
 * the detected skeleton. Pure geometry — unit-testable without any GL
 * context. The renderer applies this as the base transform before TPS
 * per-vertex warping.
 */
export function computeGarmentFit(landmarks: PoseLandmark[], category: GarmentCategory) {
  const ls = landmarks[BODY_LANDMARKS.LEFT_SHOULDER];
  const rs = landmarks[BODY_LANDMARKS.RIGHT_SHOULDER];
  const lh = landmarks[BODY_LANDMARKS.LEFT_HIP];
  const rh = landmarks[BODY_LANDMARKS.RIGHT_HIP];
  if (!ls || !rs || !lh || !rh) return null;

  const centerX = ((ls.x + rs.x + lh.x + rh.x) / 4 - 0.5) * 2;
  const centerY = (0.5 - (ls.y + lh.y) / 2) * 2;
  const shoulderWidth = Math.abs(rs.x - ls.x);
  const torsoHeight = Math.abs(lh.y - ls.y);
  const rotationZ = -Math.atan2(rs.y - ls.y, rs.x - ls.x);

  return {
    position: [centerX, centerY, 0] as [number, number, number],
    scaleX: Math.max(shoulderWidth * 2.5, 0.01),
    scaleY: Math.max(torsoHeight * 2.5, 0.01),
    rotationZ,
    anchorIndices: requiredAnchors(category),
  };
}

export function createGarmentRenderer(_config: GarmentRendererConfig): never {
  throw new Error(
    'GarmentRenderer requires a development build with expo-gl (PLAN.md Phase 3). ' +
    'The camera milestone ships the capture flow; the real-time overlay lands with the dev build.'
  );
}
