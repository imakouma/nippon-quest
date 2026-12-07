import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { landmarkFootprint, landmarkObstacles, overlaps } from '../../scripts/maps/landmarkClearance';

const assets = new URL('../../assets/field-objects/', import.meta.url);
const maps = new URL('../../maps/', import.meta.url);
const prefectures = readdirSync(new URL('../../content/prefectures/', import.meta.url))
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.slice(0, -5));

it.each(prefectures)('%s の名所画像が既存の物体・通路・他の名所画像に重ならない', (area) => {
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
    const reserved = landmarkObstacles(`${area}-${kind}`, map);
    for (const point of landmarks) {
      expect(frames.delete(point.name), point.name).toBe(true);
      const sourceArea = point.properties?.find(
        (property: { name: string }) => property.name === 'sourceArea',
      )?.value;
      if (typeof sourceArea === 'string') {
        pointsBySourceArea.set(sourceArea, (pointsBySourceArea.get(sourceArea) ?? 0) + 1);
      }
      const { w, h } = atlas.frames[point.name].frame;
      const bounds = landmarkFootprint(point, w, h);
      expect(bounds.x, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.y, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.x + w, point.name).toBeLessThanOrEqual(map.width * t);
      expect(bounds.y + h, point.name).toBeLessThanOrEqual(map.height * t);
      const conflict = reserved.find((other) => overlaps(bounds, other));
      expect(conflict?.name, point.name).toBeUndefined();
      reserved.push(bounds);
    }
  }
  expect([...frames]).toEqual([]);
  for (const [sourceArea, count] of pointsBySourceArea) {
    expect(count, sourceArea).toBeGreaterThanOrEqual(10);
  }
});
