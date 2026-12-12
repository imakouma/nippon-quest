import { expect, it } from 'vitest';
import { landmarkBaseTiles, nearestLandmarkApproach } from '../../src/core/world/landmarkFootprint';

it('blocks the ground under a wide landmark and leaves the space behind the roof open', () => {
  const terrain = { width: 5, height: 5, tiles: Array<number>(25).fill(0) };
  expect(landmarkBaseTiles(40, 47, 48, 16, terrain)).toEqual([11, 12, 13]);
});

it('uses the projected ground for elevated landmarks', () => {
  const terrain = { width: 5, height: 5, tiles: Array<number>(25).fill(2) };
  expect(landmarkBaseTiles(40, 39, 16, 16, terrain)).toEqual([12]);
});

it('finds the nearest shore without wrapping to the opposite edge of the map', () => {
  const shore = new Set([3, 6, 10]);
  expect(nearestLandmarkApproach([4], 4, 3, (tile) => shore.has(tile))).toEqual({
    tile: 6,
    distance: 2,
  });
});
