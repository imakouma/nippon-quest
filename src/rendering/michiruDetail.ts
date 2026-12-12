export const MICHIRU_FRAME_SIZE = 64;
export const MICHIRU_SCALE = 16 / MICHIRU_FRAME_SIZE;
let flightArt: HTMLImageElement | undefined;

export async function loadMichiruDetail(base: string): Promise<void> {
  const image = new Image();
  image.src = `${base}/assets/sprites/characters/michiru-flight-hd.png`;
  try {
    await image.decode();
    flightArt = image;
  } catch {
    flightArt = undefined;
  }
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
