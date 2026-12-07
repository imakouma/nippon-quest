import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import inspections from '../../content/field-landmark-inspections.json';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { landmarkBaseTiles, nearestLandmarkApproach } from '../../src/core/world/landmarkFootprint';
import { terrainElevationFromObjects } from '../../src/core/world/terrainElevation';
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
    const elevation = terrainElevationFromObjects(map.width, map.height, t, layer('elevation')?.objects);
    const ground: number[] = layer('background')?.data ?? [];
    const reservedTiles = new Set<number>(
      layer('objects')?.objects.map(
        (object: { x: number; y: number }) => Math.floor(object.y / t) * map.width + Math.floor(object.x / t),
      ),
    );
    const collidingTiles = new Set<number>();
    const approaches: { name: string; base: number[] }[] = [];
    for (const point of landmarks) {
      expect(frames.delete(point.name), point.name).toBe(true);
      const sourceArea = point.properties?.find(
        (property: { name: string }) => property.name === 'sourceArea',
      )?.value;
      if (typeof sourceArea === 'string') {
        pointsBySourceArea.set(sourceArea, (pointsBySourceArea.get(sourceArea) ?? 0) + 1);
      }
      const { w, h } = atlas.frames[point.name].frame;
      const inspection = inspections[point.name as keyof typeof inspections];
      expect(inspection?.name, point.name).toBeTruthy();
      expect('detail' in inspection ? inspection.detail : inspection.area, point.name).toBeTruthy();
      const base = landmarkBaseTiles(point.x, point.y, w, t, elevation);
      expect(base.length, point.name).toBeGreaterThan(0);
      for (const tile of base) {
        expect([ROAD_TILE, STAIRS_TILE], point.name).not.toContain(ground[tile]);
        expect(reservedTiles.has(tile), point.name).toBe(false);
        expect(collidingTiles.has(tile), point.name).toBe(false);
        collidingTiles.add(tile);
      }
      approaches.push({ name: point.name, base });
      const bounds = landmarkFootprint(point, w, h);
      expect(bounds.x, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.y, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.x + w, point.name).toBeLessThanOrEqual(map.width * t);
      expect(bounds.y + h, point.name).toBeLessThanOrEqual(map.height * t);
      const conflict = reserved.find((other) => overlaps(bounds, other));
      expect(conflict?.name, point.name).toBeUndefined();
      reserved.push(bounds);
    }
    const collision: number[] = layer('collision')?.data ?? [];
    const shores = new Set<number>();
    for (const { name, base } of approaches) {
      const approach = nearestLandmarkApproach(
        base,
        map.width,
        map.height,
        (tile) =>
          collision[tile] === 0 && !collidingTiles.has(tile) && !reservedTiles.has(tile) && !shores.has(tile),
      );
      expect(approach, name).toBeDefined();
      if (approach && approach.distance > 1) shores.add(approach.tile);
    }
  }
  expect([...frames]).toEqual([]);
  for (const [sourceArea, count] of pointsBySourceArea) {
    expect(count, sourceArea).toBeGreaterThanOrEqual(10);
  }
});
