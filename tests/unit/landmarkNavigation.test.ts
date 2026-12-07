import { expect, it } from 'vitest';
import { landmarkNavigation } from '../../scripts/maps/landmarkNavigation';

it('preserves a one-tile passage between two walkable areas', () => {
  const terrain = { width: 3, height: 3, tiles: Array<number>(9).fill(0) };
  const navigation = landmarkNavigation(terrain, [0, 3, 0, 0, 0, 0, 0, 3, 0], new Set());
  expect(navigation.narrowPassages.has(4)).toBe(true);
  expect(navigation.separatesLand(new Set([4]))).toBe(true);
});

it('detects two footprints that together split a two-tile-wide path', () => {
  const terrain = { width: 3, height: 2, tiles: Array<number>(6).fill(0) };
  const navigation = landmarkNavigation(terrain, [0, 0, 0, 0, 0, 0], new Set());
  expect(navigation.separatesLand(new Set([1]))).toBe(false);
  expect(navigation.separatesLand(new Set([1, 4]))).toBe(true);
});
