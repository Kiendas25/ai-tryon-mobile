/**
 * On-device body tracking (PLAN.md Phase 2).
 *
 * Production design: MediaPipe Pose Landmarker (heavy) running on the GPU
 * delegate, emitting 33 landmarks + a segmentation mask per frame at 30fps.
 * The landmarks feed the Three.js garment warper (components/camera/
 * GarmentRenderer) and the occlusion body-mesh.
 *
 * IMPORTANT: the MediaPipe native/WASM runtime is NOT available inside
 * Expo Go. It requires a development build (expo-dev-client) with the
 * vision-camera MediaPipe plugin, or a custom dev client. Until that build
 * is produced, this module exposes the pure geometry helpers (no ML deps)
 * so the rest of the pipeline can be wired and unit-tested.
 */

export interface PoseLandmark {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  z: number; // relative depth
  visibility: number; // 0..1
}

export interface BodyTrackingResult {
  landmarks: PoseLandmark[];
  timestamp: number;
}

/** Convert normalized MediaPipe landmarks to symmetric GL-style coords. */
export function landmarksToSceneSpace(landmarks: PoseLandmark[]): Array<[number, number, number]> {
  return landmarks.map(lm => [
    (lm.x - 0.5) * 2,   // x: -1..1
    (0.5 - lm.y) * 2,   // y: +up
    -lm.z * 2,          // z: -toward camera
  ]);
}

/** Landmark subset used to anchor a garment category on the skeleton. */
export function pickAnchors(landmarks: PoseLandmark[], indices: number[]): PoseLandmark[] {
  return indices.map(i => landmarks[i]).filter(Boolean);
}

/** Body measurements (normalized units) used to scale garments. */
export function calculateBodyMeasurements(landmarks: PoseLandmark[]) {
  const dist = (a: number, b: number) => {
    const l1 = landmarks[a];
    const l2 = landmarks[b];
    if (!l1 || !l2) return 0;
    return Math.sqrt((l1.x - l2.x) ** 2 + (l1.y - l2.y) ** 2 + (l1.z - l2.z) ** 2);
  };
  return {
    shoulderWidth: dist(11, 12),
    torsoHeight: dist(11, 23),
    hipWidth: dist(23, 24),
    leftArmLength: dist(11, 13) + dist(13, 15),
    rightArmLength: dist(12, 14) + dist(14, 16),
    leftLegLength: dist(23, 25) + dist(25, 27),
    rightLegLength: dist(24, 26) + dist(26, 28),
  };
}

/**
 * Stub hook for the current milestone: always reports "not ready" so the
 * camera screen can show an honest status instead of a fake one. Replaced
 * by the MediaPipe-backed implementation in the dev-build milestone.
 */
export function useBodyTracking(_opts: { enabled?: boolean } = {}) {
  return {
    isReady: false,
    error: 'On-device pose estimation requires a development build with the MediaPipe runtime (PLAN.md Phase 2).',
  };
}
