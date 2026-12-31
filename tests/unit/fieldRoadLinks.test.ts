import { readFileSync, readdirSync } from 'node:fs';
import { test, expect } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
const maps = new URL('../../maps/', import.meta.url);
test.each(readdirSync(maps).filter((name) => name.endsWith('-field.json')))(
  '%s の道が町から各目的地の手前まで連続する',
  (name) => {
    const map: {
      width: number;
      layers: {
        name: string;
        data?: number[];
        objects?: {
          properties?: { name: string; value: unknown }[];
          x: number;
          y: number;
          type: string;
          name: string;
        }[];
      }[];
    } = JSON.parse(readFileSync(new URL(name, maps), 'utf8'));
    const w = map.width;
    const tiles = map.layers.find((l) => l.name === 'background')!.data!;
    const objects = map.layers.find((l) => l.name === 'objects')!.objects!;
    const road = new Set(tiles.flatMap((t, i) => (t === ROAD_TILE || t === STAIRS_TILE ? [i] : [])));
    const neighbors = (i: number) =>
      [i - w, i + w, i - 1, i + 1].filter((j) => Math.abs((i % w) - (j % w)) <= 1);
    const town = objects.find((o) => o.name === 'to_town')!;
    const connected = new Set([(town.y / 16) * w + town.x / 16]);
    for (const i of connected) for (const j of neighbors(i)) if (road.has(j)) connected.add(j);
    expect(connected).toEqual(road);
    const collision = map.layers.find((l) => l.name === 'collision')!.data!;
    for (const o of objects) {
      if (
        o.type === 'interPrefectureLink' &&
        o.properties?.some((p) => p.name === 'infrastructure' && p.value === 'bridge')
      ) {
        const target = o.properties.find((p) => p.name === 'targetSpawn')?.value;
        const arrival = objects.find((p) => p.type === 'spawn' && p.name === target)!;
        const gate = (o.y / 16) * w + o.x / 16;
        const landing = (arrival.y / 16) * w + arrival.x / 16;
        expect(neighbors(gate), o.name).toContain(landing);
        for (const tile of [gate, landing]) {
          expect(connected.has(tile), o.name).toBe(true);
          expect(collision[tile], o.name).toBe(0);
        }
      }
      if (
        ![
          'transition',
          'landmark',
          'midboss',
          'regionBoss',
          'regionGate',
          'specialty',
          'chest',
          'interPrefectureLink',
        ].includes(o.type)
      )
        continue;
      const i = (o.y / 16) * w + o.x / 16;
      expect(
        [i, ...neighbors(i)].some((j) => connected.has(j)),
        o.name,
      ).toBe(true);
    }
  },
);
