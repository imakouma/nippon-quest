import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { projectedWorldY, terrainElevationFromObjects } from '../../src/core/world/terrainElevation';

const assets = new URL('../../assets/field-objects/', import.meta.url);
const maps = new URL('../../maps/', import.meta.url);
const prefectures = readdirSync(new URL('../../content/prefectures/', import.meta.url))
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.slice(0, -5));

it.each(prefectures)('%s の名所画像が道路・階段・出入口を覆わない', (area) => {
  const atlas = JSON.parse(readFileSync(new URL(`${area}/landmarks.json`, assets), 'utf8'));
  const frames = new Set<string>(Object.keys(atlas.frames));
  expect(frames.size).toBeGreaterThanOrEqual(60);
  const pointsBySourceArea = new Map<string, number>();
  for (const kind of ['field', 'enclave']) {
    const filename = new URL(`${area}-${kind}.json`, maps);
    if (!existsSync(filename)) continue;
    const map = JSON.parse(readFileSync(filename, 'utf8'));
    const layer = (name: string) => map.layers.find((entry: { name: string }) => entry.name === name);
    const landmarks = layer('real-world-landmarks')?.objects;
    if (!landmarks) continue;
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
    for (const point of landmarks) {
      expect(frames.delete(point.name), point.name).toBe(true);
      const sourceArea = point.properties?.find(
        (property: { name: string }) => property.name === 'sourceArea',
      )?.value;
      if (typeof sourceArea === 'string') {
        pointsBySourceArea.set(sourceArea, (pointsBySourceArea.get(sourceArea) ?? 0) + 1);
      }
      const { w, h } = atlas.frames[point.name].frame;
      const x = point.x - w / 2;
      const y = point.y - h;
      expect(x, point.name).toBeGreaterThanOrEqual(0);
      expect(y, point.name).toBeGreaterThanOrEqual(0);
      expect(x + w, point.name).toBeLessThanOrEqual(map.width * t);
      expect(y + h, point.name).toBeLessThanOrEqual(map.height * t);
      expect(
        reserved.find((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y),
        point.name,
      ).toBeUndefined();
    }
  }
  expect([...frames]).toEqual([]);
  for (const [sourceArea, count] of pointsBySourceArea) {
    expect(count, sourceArea).toBeGreaterThanOrEqual(10);
  }
});
