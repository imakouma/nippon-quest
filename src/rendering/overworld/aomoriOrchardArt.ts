import type Phaser from 'phaser';
import { NQ } from '../palette';
import { addImage, addSheet } from '../sheet';
import {
  AOMORI_GRASS_VARIANTS,
  AOMORI_WET_SAND,
  aomoriGrassTile,
  GRASS_ROAD_VARIANTS,
  VIEW,
} from './overworldView';

const MATERIALS = 'aomori-orchard-materials';
const APPLE_SOURCE = 'aomori-orchard-tree-source';
const WOODLAND_SOURCE = 'aomori-woodland-ridges-source';
export const AOMORI_WOODLAND = 'aomori-woodland-ridges';
export const AOMORI_APPLE_TREE = 'aomori-orchard-tree';
export const AOMORI_SAKURA_TREE = 'aomori-sakura-tree';
const materialUrl = new URL('../../../assets/tilesets/aomori-orchard-ground.webp', import.meta.url).href;
const appleTreeUrl = new URL('../../../assets/tilesets/aomori-orchard-tree-variants.webp', import.meta.url)
  .href;
const woodlandUrl = new URL('../../../assets/tilesets/aomori-woodland-ridges.webp', import.meta.url).href;
const sakuraUrl = new URL('../../../assets/tilesets/aomori-sakura-tree.webp', import.meta.url).href;

export function queueAomoriOrchardArt(scene: Phaser.Scene, mapKey: string): void {
  if (mapKey !== 'aomori-field') return;
  if (!scene.textures.exists(MATERIALS)) scene.load.image(MATERIALS, materialUrl);
  if (!scene.textures.exists(APPLE_SOURCE)) scene.load.image(APPLE_SOURCE, appleTreeUrl);
  if (!scene.textures.exists(WOODLAND_SOURCE)) scene.load.image(WOODLAND_SOURCE, woodlandUrl);
  if (!scene.textures.exists(AOMORI_SAKURA_TREE)) scene.load.image(AOMORI_SAKURA_TREE, sakuraUrl);
}

const daylight = Uint8ClampedArray.from({ length: 256 }, (_, value) => 255 * (value / 255) ** 0.83);

function brightenTerrain(source: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(source, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    pixels.data[offset] = daylight[pixels.data[offset]!]!;
    pixels.data[offset + 1] = daylight[pixels.data[offset + 1]!]!;
    pixels.data[offset + 2] = daylight[pixels.data[offset + 2]!]!;
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function paintWoodland(
  context: CanvasRenderingContext2D,
  sheet: HTMLCanvasElement,
  columns: number,
  tile: number,
  grass: (id: number, variant: number) => void,
): void {
  const frame = sheet.height;
  // Reduce foliage to the 16-pixel grid and a small palette, like the field sprites.
  const foliage = document.createElement('canvas');
  foliage.width = 32;
  foliage.height = 16;
  const foliageContext = foliage.getContext('2d')!;
  foliageContext.drawImage(sheet, 0, 0, frame * 2, frame, 0, 0, 32, 16);
  const pixels = foliageContext.getImageData(0, 0, 32, 16);
  const greens = [
    [39, 89, 54],
    [49, 106, 60],
    [61, 123, 67],
    [78, 140, 74],
    [100, 157, 83],
    [126, 174, 94],
  ] as const;
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    const shade = Math.min(greens.length - 1, Math.floor(pixels.data[offset + 1]! / 34));
    pixels.data.set(greens[shade]!, offset);
  }
  foliageContext.putImageData(pixels, 0, 0);
  for (let mask = 0; mask <= 16; mask++) {
    const id = VIEW.FOREST + mask;
    const tx = (id % columns) * tile;
    const ty = Math.floor(id / columns) * tile;
    const connections = mask === 16 ? 15 : mask;
    grass(id, mask % AOMORI_GRASS_VARIANTS);
    context.save();
    context.translate(tx, ty);
    context.beginPath();
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const edge = Math.min(
          connections & 1 ? tile : y,
          connections & 2 ? tile : tile - 1 - x,
          connections & 4 ? tile : tile - 1 - y,
          connections & 8 ? tile : x,
        );
        const canopy = Math.sin(x * 0.91) * Math.cos(y * 0.77);
        if (edge > tile * (0.09 + canopy * 0.077)) context.rect(x, y, 1, 1);
      }
    }
    context.clip();
    context.drawImage(foliage, mask === 16 ? 0 : 16, 0, 16, 16, 0, 0, tile, tile);
    context.restore();
  }
  for (const [id, frameIndex, flipped] of [
    [VIEW.PEAK, 2, false],
    [VIEW.PEAK2, 2, true],
    [VIEW.PEAK_SNOW, 3, false],
    [VIEW.RIDGE, 3, false],
    [VIEW.RIDGE2, 3, true],
  ] as const) {
    grass(id, flipped ? 5 : 2);
    const tx = (id % columns) * tile;
    const ty = Math.floor(id / columns) * tile;
    context.save();
    context.translate(tx + (flipped ? tile : 0), ty);
    if (flipped) context.scale(-1, 1);
    context.drawImage(sheet, frameIndex * frame, 0, frame, frame, 0, 0, tile, tile);
    context.restore();
  }
}

function paintBeach(
  context: CanvasRenderingContext2D,
  columns: number,
  tile: number,
  grass: (id: number, variant: number) => void,
): void {
  const dry = ['#c9ad7c', '#dfc79a', '#e4cfa5', '#ead8b2', '#f4e4c0'];
  const wet = ['#9f8864', '#b8a17a', '#c5ae87', '#d0b991', '#dac4a0'];
  const paintTile = (id: number, edges: number, coast: number) => {
    grass(id, id % AOMORI_GRASS_VARIANTS);
    const tx = (id % columns) * tile;
    const ty = Math.floor(id / columns) * tile;
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const distances = [y, tile - 1 - x, tile - 1 - y, x];
        const edge = Math.min(...distances.map((distance, side) => (edges & (1 << side) ? distance : tile)));
        const ripple = (Math.sin(x * 0.7 + y * 0.8) + 1) * tile * 0.06;
        if (edge < tile * 0.07 + ripple) continue;
        const damp = coast >= 0 && distances[coast]! < tile * 0.2 + ripple;
        const grain = ((Math.imul(x + id, 18973) ^ Math.imul(y + 1, 31337) ^ (x * y * 113)) >>> 3) % 23;
        const shade = grain === 0 ? 0 : grain < 6 ? 1 : grain < 17 ? 2 : grain < 22 ? 3 : 4;
        context.fillStyle = (damp || edge < tile * 0.18 ? wet : dry)[shade]!;
        context.fillRect(tx + x, ty + y, 1, 1);
      }
    }
  };
  paintTile(VIEW.SAND, 0, -1);
  paintTile(VIEW.SAND2, 0, -1);
  for (let mask = 0; mask < 16; mask++) paintTile(VIEW.SAND_EDGE + mask, 15 ^ mask, -1);
  for (let direction = 0; direction < 4; direction++) {
    const bit = 1 << direction;
    for (let edges = 0; edges < 8; edges++) {
      const grassEdges = (edges & (bit - 1)) | ((edges & ~(bit - 1)) << 1);
      paintTile(AOMORI_WET_SAND + direction * 8 + edges, grassEdges, direction);
    }
  }
}

/** Build road joins from the same grass and soil art, independent of the map's collision layer. */
export function aomoriGroundAtlas(
  scene: Phaser.Scene,
  baseKey: string,
  columns: number,
  tile: number,
): string {
  if (!scene.textures.exists(AOMORI_APPLE_TREE) && scene.textures.exists(APPLE_SOURCE)) {
    const source = scene.textures.get(APPLE_SOURCE).getSourceImage() as HTMLImageElement;
    addSheet(scene.textures, AOMORI_APPLE_TREE, brightenTerrain(source), 80, 80);
  }
  if (!scene.textures.exists(AOMORI_WOODLAND) && scene.textures.exists(WOODLAND_SOURCE)) {
    const source = scene.textures.get(WOODLAND_SOURCE).getSourceImage() as HTMLImageElement;
    addImage(scene.textures, AOMORI_WOODLAND, brightenTerrain(source));
  }
  if (!scene.textures.exists(MATERIALS)) return baseKey;
  const key = `aomori-orchard-ground-${tile}`;
  if (scene.textures.exists(key)) return key;
  const base = scene.textures.get(baseKey).getSourceImage() as HTMLCanvasElement;
  const material = brightenTerrain(scene.textures.get(MATERIALS).getSourceImage() as HTMLImageElement);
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
  paintBeach(ctx, columns, tile, paint);
  // Keep the existing tree and reeds. Replace the flat grass pixels under them.
  const baseContext = base.getContext('2d')!;
  const grassColors = new Set([NQ.leaf, NQ.green].map((color) => Number.parseInt(color.slice(1), 16)));
  for (const id of [VIEW.SAKURA, VIEW.MARSH, VIEW.MARSH2]) {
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
  if (scene.textures.exists(AOMORI_WOODLAND)) {
    const woodland = scene.textures.get(AOMORI_WOODLAND).getSourceImage() as HTMLCanvasElement;
    paintWoodland(ctx, woodland, columns, tile, paint);
  }
  if (tile === 16 && scene.textures.exists(AOMORI_SAKURA_TREE)) {
    const sakura = scene.textures.get(AOMORI_SAKURA_TREE).getSourceImage() as HTMLImageElement;
    paint(VIEW.SAKURA, 2);
    ctx.drawImage(
      sakura,
      (VIEW.SAKURA % columns) * tile,
      Math.floor(VIEW.SAKURA / columns) * tile,
      tile,
      tile,
    );
  }
  addImage(scene.textures, key, canvas);
  return key;
}
