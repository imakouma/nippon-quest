import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { areaMapTerrainColor } from '../../src/ui/field/areaMapTerrain';

it('全国と離島の地図で地形色を解決し、階段には道の色を使う', () => {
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

  expect(used.has(STAIRS_TILE)).toBe(true);
  expect(areaMapTerrainColor(STAIRS_TILE)).toBe(areaMapTerrainColor(ROAD_TILE));
  for (const id of used) expect(areaMapTerrainColor(id), String(id)).toMatch(/^#[0-9a-f]{6}$/i);
});
