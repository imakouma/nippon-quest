import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { projectedWorldY, terrainElevationFromObjects } from '../../src/core/world/terrainElevation';

const assets = new URL('../../assets/field-objects/', import.meta.url);
const prefectures = readdirSync(assets, { withFileTypes: true }).filter((entry) => entry.isDirectory());

it.each(prefectures.map((entry) => entry.name))('%s の名所画像が道路・階段・出入口を覆わない', (area) => {
  const map = JSON.parse(readFileSync(new URL(`../../maps/${area}-field.json`, import.meta.url), 'utf8'));
  const atlas = JSON.parse(readFileSync(new URL(`${area}/landmarks.json`, assets), 'utf8'));
  const layer = (name: string) => map.layers.find((entry: { name: string }) => entry.name === name);
  const t = map.tilewidth;
  const elevation = terrainElevationFromObjects(map.width, map.height, t, layer('elevation')?.objects);
  const reserved = (layer('background').data as number[]).flatMap((id, i) => {
    if (id !== ROAD_TILE && id !== STAIRS_TILE) return [];
    const x = (i % map.width) * t;
    const y = Math.floor(i / map.width) * t;
    const top = projectedWorldY(y, elevation.tiles[i]!);
    return [{ x, y: top, w: t, h: t + y - top }];
  });
  for (const entry of layer('objects').objects) {
    if (['spawn', 'transition', 'interPrefectureLink', 'regionGate'].includes(entry.type)) {
      reserved.push({ x: entry.x, y: entry.y, w: entry.width || t, h: entry.height || t });
    }
  }
  const landmarks = layer('real-world-landmarks').objects;
  expect(landmarks).toHaveLength(Object.keys(atlas.frames).length);
  for (const point of landmarks) {
    const { w, h } = atlas.frames[point.name].frame;
    const x = point.x - w / 2;
    const y = point.y - h;
    expect(x, point.name).toBeGreaterThanOrEqual(0);
    expect(y, point.name).toBeGreaterThanOrEqual(0);
    expect(
      reserved.find((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y),
      point.name,
    ).toBeUndefined();
  }
});
