export const MICHIRU_FRAME_SIZE = 64;
export const MICHIRU_SCALE = 16 / MICHIRU_FRAME_SIZE;
let flightArt: HTMLImageElement | undefined;
let portraitUrl: string | undefined;

export async function loadMichiruDetail(base: string): Promise<void> {
  const image = new Image();
  image.src = `${base}/assets/sprites/characters/michiru-flight-hd.png`;
  try {
    await image.decode();
    flightArt = image;
  } catch {
    flightArt = undefined;
  }
  portraitUrl = undefined;
}

/** Keep frame dimensions identical when the external image is unavailable. */
export function michiruDetailSheet(fallback: () => HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 3 * MICHIRU_FRAME_SIZE;
  canvas.height = 4 * MICHIRU_FRAME_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(flightArt ?? fallback(), 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Crop the same first frame for the field HUD and the arrival dialogue. */
export function michiruPortraitUrl(sheet: () => HTMLCanvasElement): string {
  if (portraitUrl) return portraitUrl;
  const size = MICHIRU_FRAME_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  canvas
    .getContext('2d', { willReadFrequently: true })!
    .drawImage(sheet(), 0, 0, size, size, 0, 0, size, size);
  portraitUrl = canvas.toDataURL();
  return portraitUrl;
}
