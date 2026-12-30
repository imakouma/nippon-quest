import type { HeroAppearance } from './characters';
import { createPortrait } from './aomoriAvatar/portrait';
import { mountMichiruPortrait } from './aomoriAvatar/michiruPortrait';

let hero: { key: string; url: string } | undefined;
let michiru: string | undefined;

// Small, non-interactive HUD icons share one snapshot. Release the GL context immediately.
export function heroPortraitUrl(appearance: HeroAppearance): string {
  const key = JSON.stringify(appearance);
  if (hero?.key === key) return hero.url;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 224;
  const view = createPortrait(canvas);
  if (!view) return '';
  try {
    view.set(appearance, {});
    view.rotate(-0.17);
    const url = canvas.toDataURL();
    hero = { key, url };
    return url;
  } finally {
    view.dispose();
  }
}

export function michiruArtUrl(): string {
  if (michiru) return michiru;
  const canvas = document.createElement('canvas');
  const dispose = mountMichiruPortrait(canvas, true);
  if (!dispose) return '';
  try {
    michiru = canvas.toDataURL();
    return michiru;
  } finally {
    dispose();
  }
}
