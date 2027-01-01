import { bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import inspections from '../../content/field-landmark-inspections.json';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import {
  landmarkBaseTiles,
  landmarkPlacementScale,
  nearestLandmarkApproach,
} from '../../src/core/world/landmarkFootprint';
import { terrainElevationFromObjects } from '../../src/core/world/terrainElevation';
import { FIELD_WATER_TILE, landmarkNavigation } from '../../scripts/maps/landmarkNavigation';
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
    const landmarkLayers = map.layers.filter(
      (layer: { name: string }) => layer.name === 'real-world-landmarks',
    );
    expect(landmarkLayers.length, filename.pathname).toBeLessThanOrEqual(1);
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
    // Mirror addRealWorldLandmarks: a bridge opens only its three deck tiles.
    const collision: number[] = layer('collision').data.slice();
    const decks = new Set<number>();
    for (const point of landmarks) {
      for (const site of bridgeSpans(point.name)) {
        for (const step of [-1, 0, 1]) {
          const { x, z } = bridgeTile(site, step);
          const tile = z * map.width + x;
          expect(ground[tile], point.name).toBe(FIELD_WATER_TILE);
          expect(reservedTiles.has(tile), point.name).toBe(false);
          expect(decks.has(tile), point.name).toBe(false);
          decks.add(tile);
          collision[tile] = 0;
        }
      }
    }
    const navigation = landmarkNavigation(elevation, collision, reservedTiles);
    const spriteBases = new Set<number>();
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
      const frame = atlas.frames[point.name].frame;
      const scale = landmarkPlacementScale(point.properties);
      const [w, h] = [frame.w * scale, frame.h * scale];
      const inspection = inspections[point.name as keyof typeof inspections];
      expect(inspection?.name, point.name).toBeTruthy();
      expect('detail' in inspection ? inspection.detail : inspection.area, point.name).toBeTruthy();
      const base = landmarkBaseTiles(point.x, point.y, w, t, elevation);
      expect(base.length, point.name).toBeGreaterThan(0);
      const waterfront = point.properties?.some(
        (property: { name: string; value: unknown }) =>
          property.name === 'waterfront' && property.value === true,
      );
      expect(
        base.some((tile) => ground[tile] === FIELD_WATER_TILE),
        point.name,
      ).toBe(!!waterfront);
      // Bridge sprites retain their atlas bounds, but their old base does not block movement.
      const bridge = bridgeSpans(point.name).length > 0;
      for (const tile of base) {
        expect([ROAD_TILE, STAIRS_TILE], point.name).not.toContain(ground[tile]);
        expect(reservedTiles.has(tile), point.name).toBe(false);
        expect(spriteBases.has(tile), point.name).toBe(false);
        spriteBases.add(tile);
        if (!bridge) {
          expect(decks.has(tile), point.name).toBe(false);
          expect(navigation.narrowPassages.has(tile), point.name).toBe(false);
          collidingTiles.add(tile);
        }
      }
      if (!bridge) approaches.push({ name: point.name, base });
      const bounds = landmarkFootprint(point, w, h);
      expect(bounds.x, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.y, point.name).toBeGreaterThanOrEqual(0);
      expect(bounds.x + w, point.name).toBeLessThanOrEqual(map.width * t);
      expect(bounds.y + h, point.name).toBeLessThanOrEqual(map.height * t);
      const conflict = reserved.find((other) => overlaps(bounds, other));
      expect(conflict?.name, point.name).toBeUndefined();
      reserved.push(bounds);
    }
    expect(navigation.separatesLand(collidingTiles), map.name).toBe(false);
    expect(landmarkNavigation(elevation, collision, new Set()).separatesLand(collidingTiles), map.name).toBe(
      false,
    );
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
