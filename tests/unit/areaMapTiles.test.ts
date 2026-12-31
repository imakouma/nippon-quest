import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { areaMapTiles } from '../../src/rendering/overworld/fieldArt';

afterEach(() => vi.unstubAllGlobals());

it('県と離島の拡大地図が使う地面だけを一枚にまとめ、階段には道の絵を使う', () => {
  const maps = new URL('../../maps/', import.meta.url);
  const used = new Set<number>();
  for (const name of readdirSync(maps).filter((f) => /-(field|enclave)\.json$/.test(f))) {
    const map = JSON.parse(readFileSync(new URL(name, maps), 'utf8')) as {
      layers: { name: string; data: number[] }[];
    };
    for (const id of map.layers.find((l) => l.name === 'background')!.data) {
      if (id !== 3) used.add(id); // 海は地図の背景色を見せる
    }
  }

  const pixels = new Set<number>();
  const context = {
    fillRect(x: number, y: number, w: number, h: number) {
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) pixels.add((x + dx) * 16 + y + dy);
      }
    },
  };
  const createElement = vi.fn(() => ({ getContext: () => context }));
  vi.stubGlobal('document', { createElement });
  const sheet = areaMapTiles();
  expect(areaMapTiles()).toBe(sheet);
  expect(createElement).toHaveBeenCalledOnce();
  expect(new Set(sheet.offsets.keys())).toEqual(used);
  expect(sheet.offsets.get(STAIRS_TILE)).toBe(sheet.offsets.get(ROAD_TILE));
  const frames = used.size - 1;
  expect(sheet.canvas.width).toBe(16 * frames);
  expect(sheet.canvas.height).toBe(16);
  expect([...new Set(sheet.offsets.values())].sort((a, b) => a - b)).toEqual(
    Array.from({ length: frames }, (_, i) => i * 16),
  );
  expect(pixels.size).toBe(16 * 16 * frames);
});
