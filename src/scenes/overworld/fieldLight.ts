import type Phaser from 'phaser';

type Camera = Phaser.Cameras.Scene2D.Camera;
interface Lighting {
  fadeEffect: Pick<Camera['fadeEffect'], 'isRunning' | 'isComplete' | 'direction' | 'progress'>;
  flashEffect: Pick<Camera['flashEffect'], 'isRunning' | 'progress'>;
}

const atNight = new WeakSet<Lighting>();

export async function withFestivalNight(camera: Lighting, show: () => Promise<void>) {
  atNight.add(camera);
  try {
    await show();
  } finally {
    atNight.delete(camera);
  }
}

/** Phaser owns the clock and completion events. Only the visible field changes brightness. */
export function fieldLight(camera: Lighting, reducedMotion = false): string {
  const { fadeEffect: fade, flashEffect: flash } = camera;
  let light = 1;
  if (fade.isRunning) light = fade.direction ? 1 - fade.progress : fade.progress;
  else if (fade.isComplete && fade.direction) light = 0;
  if (!reducedMotion && flash.isRunning) light *= 1 + 0.15 * (1 - flash.progress);
  if (atNight.has(camera)) return `brightness(${light * 0.5}) saturate(0.8) hue-rotate(22deg)`;
  return light === 1 ? '' : `brightness(${light})`;
}
