import { expect, test } from 'vitest';
import { fieldMap } from './miniMap';
import { start, base } from './field';

test('本編の東北地方図で青森を示し、歩くと地形はそのまま現在地だけが動く', () => {
  const map = fieldMap(start);
  const moved = fieldMap({ x: 62, z: 69 });
  expect(map.id).toBe('tohoku');
  expect(map.detail?.width).toBe(128);
  expect(moved.hero![0]).toBeGreaterThan(map.hero![0]);
  expect(moved.hero![1]).toBe(map.hero![1]);
  expect(moved.detail!.tiles).toBe(map.detail!.tiles);
  expect(map.detail?.tiles).toEqual(base.tiles);
});

test('果樹園、町への道、陸奥湾、段丘の階段を本編の地図と同じ座標で示す', () => {
  const { width, tiles } = fieldMap(start).detail!;
  expect([
    tiles[69 * width + 61],
    tiles[68 * width + 61],
    tiles[65 * width + 61],
    tiles[75 * width + 65],
  ]).toEqual([157, 163, 3, 306]);
});
