import { describe, expect, it } from 'vitest';
import { directionToTile, guidanceMarker } from '../../src/scenes/overworld/questDirection';

describe('目的地への方角', () => {
  it('斜めを含む８方向を読み上げる', () => {
    expect(directionToTile([5, 5], [9, 1])).toBe('upRight');
    expect(directionToTile([5, 5], [1, 1])).toBe('upLeft');
    expect(directionToTile([5, 5], [9, 9])).toBe('downRight');
    expect(directionToTile([5, 5], [1, 9])).toBe('downLeft');
    expect(directionToTile([5, 5], [5, 1])).toBe('up');
    expect(directionToTile([5, 5], [5, 5])).toBeNull();
  });
  it('上下左右と斜めの目印を画面の縁に置く', () => {
    for (const target of [
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
    ] as const) {
      const marker = guidanceMarker([0, 0], target)!;
      expect(marker.x >= 35 && marker.x <= 925 && marker.y >= 25 && marker.y <= 515).toBe(true);
      expect(Math.abs(marker.x - 480) >= 438 || Math.abs(marker.y - 270) >= 233).toBe(true);
    }
  });
  it('上の縁では地図とメニューに重ならない', () => {
    const left = guidanceMarker([0, 0], [-5, -10])!;
    const right = guidanceMarker([0, 0], [5, -10])!;
    expect(left.y).toBe(35);
    expect(left.x).toBeGreaterThanOrEqual(225);
    expect(right.y).toBe(35);
    expect(right.x).toBeLessThanOrEqual(545);
    expect(right.angle).toBeCloseTo(26.565, 2);
  });
  it('真左の案内も目標欄より下の縁に置く', () => {
    expect(guidanceMarker([0, 0], [-1, 0])).toEqual({ x: 40, y: 325, angle: -90 });
  });
  it('同じ方向でも角度に応じて画面上の位置と矢印を変える', () => {
    const shallow = guidanceMarker([0, 0], [8, -2])!;
    const steep = guidanceMarker([0, 0], [8, -6])!;
    const diagonal = guidanceMarker([0, 0], [4, -4])!;
    expect(diagonal.angle).toBe(45);
    expect(diagonal.y).toBe(35);
    expect(diagonal.x).toBeLessThanOrEqual(545);
    expect(shallow.angle).not.toBe(steep.angle);
    expect([shallow.x, shallow.y]).not.toEqual([steep.x, steep.y]);
    expect(guidanceMarker([1, 1], [1, 1])).toBeNull();
  });
});

import { nextRegionGate } from '../../src/scenes/overworld/questDirection';

describe('nextRegionGate', () => {
  const gates = [
    { tile: 10, between: ['a', 'b'] as [string, string], open: true },
    { tile: 20, between: ['b', 'c'] as [string, string], open: true },
    { tile: 30, between: ['a', 'c'] as [string, string], open: false },
  ];
  it('uses the first open gate on a route to an unfinished boss', () => {
    expect(nextRegionGate('a', ['c'], gates)).toBe(10);
  });
  it('checks each gate only once on a route through nine gates', () => {
    let openChecks = 0;
    const route = Array.from({ length: 9 }, (_, index) => ({
      tile: index + 10,
      between: [String(index), String(index + 1)] as const,
      get open() {
        openChecks++;
        return true;
      },
    }));
    expect(nextRegionGate('0', ['9'], route)).toBe(10);
    expect(openChecks).toBe(9);
  });
  it('keeps gate order when two open routes have the same length', () => {
    expect(
      nextRegionGate(
        'a',
        ['c'],
        [
          gates[0]!,
          { tile: 40, between: ['a', 'd'], open: true },
          { tile: 50, between: ['d', 'c'], open: true },
          gates[1]!,
        ],
      ),
    ).toBe(10);
  });
  it('does not direct the player through a closed gate', () => {
    expect(nextRegionGate('a', ['c'], [gates[2]!])).toBeNull();
  });
});
