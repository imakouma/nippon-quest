import { expect, test } from 'vitest';
import { areaMapTerrainColor } from '../../src/ui/field/areaMapTerrain';
import { NQ } from '../../src/rendering/palette';
import { orchardMap } from './miniMap';
import { start } from './walk';

test('北を上にして現在地だけを動かし、端でも陸の下地を残す', () => {
  const map = orchardMap(start);
  const [x, y] = map.hero!;
  expect([x - map.focus![0], y - map.focus![1]]).toEqual([11.5, 10.5]);
  const edge = orchardMap({ x: 10, z: -7 });
  expect(edge.hero).toEqual([x + 10, y - 7]);
  expect(edge.detail).toBe(map.detail);
  expect(edge.rows).toBe(map.rows);
  expect(map.rows[0]).toHaveLength(map.width);
  expect(map.rows[0]).toMatch(/^a+\.\.\.a+$/);
  expect(map.rows).toHaveLength(map.height);
  expect(map.width - edge.hero![0]).toBeGreaterThan(13);
});

test('道、川の曲がりと橋、階段、家、木や柵を本編の地図色で区別する', () => {
  const map = orchardMap(start);
  const { tiles, width } = map.detail!;
  const color = (x: number, z: number) => areaMapTerrainColor(tiles[(z + 10) * width + x + 11]!);
  expect(color(0, 0)).toBe(NQ.sand);
  expect(color(-1, -5)).toBe(NQ.tan);
  for (const x of [3, 4, 5]) {
    expect(color(x, 0)).toBe(NQ.vermilion);
    expect(color(x, -1)).toBe(NQ.aqua);
  }
  expect(color(1, 6)).toBe(NQ.aqua);
  expect(color(-5, -3)).toBe(NQ.brown);
  expect(color(-3, 6)).toBe(NQ.forest);
  expect(color(-2, 2)).toBe(NQ.bark);
  expect(color(-6, 1)).toBe(NQ.slate);
});
