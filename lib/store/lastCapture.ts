/**
 * Transient holder for the photo captured in the camera tab, consumed by the
 * try-on result modal. Photo URIs can be long (data/blob URLs on web), so
 * they pass through here instead of route params.
 */
export interface LastCapture {
  photoUri: string;
  garmentId: string;
}

let lastCapture: LastCapture | null = null;

export function setLastCapture(capture: LastCapture): void {
  lastCapture = capture;
}

export function getLastCapture(): LastCapture | null {
  return lastCapture;
}
