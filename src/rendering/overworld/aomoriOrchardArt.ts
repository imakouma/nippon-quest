import type Phaser from 'phaser';
import { NQ } from '../palette';
import { addImage } from '../sheet';
import { AOMORI_GRASS_VARIANTS, aomoriGrassTile, GRASS_ROAD_VARIANTS, VIEW } from './overworldView';

const MATERIALS = 'aomori-orchard-materials';
export const AOMORI_APPLE_TREE = 'aomori-orchard-tree';
const materialUrl = new URL('../../../assets/tilesets/aomori-orchard-ground.webp', import.meta.url).href;
const appleTreeUrl = new URL('../../../assets/tilesets/aomori-orchard-tree.webp', import.meta.url).href;

export function queueAomoriOrchardArt(scene: Phaser.Scene, mapKey: string): void {
  if (mapKey !== 'aomori-field') return;
  if (!scene.textures.exists(MATERIALS)) scene.load.image(MATERIALS, materialUrl);
  if (!scene.textures.exists(AOMORI_APPLE_TREE)) scene.load.image(AOMORI_APPLE_TREE, appleTreeUrl);
}

/** Build road joins from the same grass and soil art, independent of the map's collision layer. */
export function aomoriGroundAtlas(
  scene: Phaser.Scene,
  baseKey: string,
  columns: number,
  tile: number,
): string {
  if (!scene.textures.exists(MATERIALS)) return baseKey;
  const key = `aomori-orchard-ground-${tile}`;
  if (scene.textures.exists(key)) return key;
  const base = scene.textures.get(baseKey).getSourceImage() as HTMLCanvasElement;
  const material = scene.textures.get(MATERIALS).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = (base.width / 16) * tile;
  canvas.height = (base.height / 16) * tile;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
  const swatch = material.width / 2;
  const sample = swatch / 3;
  const paint = (id: number, variant: number, join?: number) => {
    const tx = (id % columns) * tile;
    const ty = Math.floor(id / columns) * tile;
    const sx = (variant % 3) * sample;
    const sy = ((Math.floor(variant / 3) + variant + 1) % 3) * sample;
    ctx.drawImage(material, sx, sy, sample, sample, tx, ty, tile, tile);
    if (join === undefined) return;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.beginPath();
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const edge = Math.min(
          join & 1 ? tile : y,
          join & 2 ? tile : tile - 1 - x,
          join & 4 ? tile : tile - 1 - y,
          join & 8 ? tile : x,
        );
        // The margins vary in clumps of grass while joined sides stay continuous.
        const tuft = Math.sin(x * 0.72 + variant) * Math.cos(y * 0.51 - variant);
        if (edge > tile * (0.2 + 0.12 * tuft)) ctx.rect(x, y, 1, 1);
      }
    }
    ctx.clip();
    ctx.drawImage(material, swatch + sx, sy, sample, sample, 0, 0, tile, tile);
    ctx.restore();
  };
  for (let variant = 0; variant < AOMORI_GRASS_VARIANTS; variant++) {
    paint(aomoriGrassTile(variant), variant);
  }
  for (let variant = 0; variant < GRASS_ROAD_VARIANTS; variant++) {
    for (let join = 0; join < 16; join++) paint(VIEW.GRASS_ROAD + variant * 16 + join, variant, join);
  }
  for (const [id, sampleIndex, shadow, tip] of [
    [VIEW.FARM, 4, '#3d672d', '#8fac58'],
    [VIEW.FARM_GOLD, 7, '#667339', '#b3a052'],
  ] as const) {
    paint(id, sampleIndex);
    const tx = (id % columns) * tile;
    const ty = Math.floor(id / columns) * tile;
    const pixel = tile / 16;
    // Stagger the seedlings over textured ground so fields still read as planted rows.
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 3; column++) {
        const x = tx + (2 + column * 5 + (row % 2)) * pixel;
        const y = ty + (3 + row * 5 + ((row + column) % 2)) * pixel;
        ctx.fillStyle = shadow;
        ctx.fillRect(x, y, 3 * pixel, pixel);
        ctx.fillStyle = tip;
        ctx.fillRect(x + pixel, y - pixel, pixel, 2 * pixel);
      }
    }
  }
  // Keep the existing tree, sand and reeds. Replace the flat grass pixels under them.
  const baseContext = base.getContext('2d')!;
  const grassColors = new Set([NQ.leaf, NQ.green].map((color) => Number.parseInt(color.slice(1), 16)));
  const edgeTiles = Array.from({ length: 16 }, (_, mask) => VIEW.SAND_EDGE + mask);
  for (const id of [VIEW.SAKURA, VIEW.MARSH, VIEW.MARSH2, ...edgeTiles]) {
    const col = id % columns;
    const row = Math.floor(id / columns);
    const { data } = baseContext.getImageData(col * 16, row * 16, 16, 16);
    ctx.save();
    ctx.beginPath();
    for (let index = 0; index < 256; index++) {
      const offset = index * 4;
      const color = (data[offset]! << 16) | (data[offset + 1]! << 8) | data[offset + 2]!;
      if (grassColors.has(color))
        ctx.rect(
          (col + (index % 16) / 16) * tile,
          (row + Math.floor(index / 16) / 16) * tile,
          tile / 16,
          tile / 16,
        );
    }
    ctx.clip();
    paint(id, 0);
    ctx.restore();
  }
  addImage(scene.textures, key, canvas);
  return key;
}
