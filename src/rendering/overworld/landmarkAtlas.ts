import type Phaser from 'phaser';
import { NQ48 } from '../palette';
import { addImage } from '../sheet';
import { landmarkPixels } from './landmarkArt';

interface Frame {
  frame: { x: number; y: number; w: number; h: number };
}

const rgba = new Map(
  NQ48.map((color) => {
    const rgb = Number.parseInt(color.slice(1), 16);
    return [color, [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255]] as const;
  }),
);

/** Build once per prefecture. The island and mainland maps share a frame table. */
export function createLandmarkAtlas(
  textures: Phaser.Textures.TextureManager,
  key: string,
  frames: Record<string, Frame>,
  descriptions: Record<string, { name: string } | undefined>,
) {
  const entries = Object.entries(frames);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(...entries.map(([, { frame: f }]) => f.x + f.w));
  canvas.height = Math.max(...entries.map(([, { frame: f }]) => f.y + f.h));
  const context = canvas.getContext('2d')!;
  const sheet = context.createImageData(canvas.width, canvas.height);
  for (const [id, { frame }] of entries) {
    const { x, y, w, h } = frame;
    const pixels = landmarkPixels(id, descriptions[id]?.name ?? id, w, h);
    for (let i = 0; i < pixels.length; i++) {
      const color = pixels[i];
      if (color) sheet.data.set(rgba.get(color)!, ((y + Math.floor(i / w)) * canvas.width + x + (i % w)) * 4);
    }
  }
  context.putImageData(sheet, 0, 0);
  addImage(textures, key, canvas);
  const atlas = textures.get(key);
  for (const [id, { frame: f }] of entries) atlas.add(id, 0, f.x, f.y, f.w, f.h);
}
