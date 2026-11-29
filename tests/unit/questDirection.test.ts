import { describe, expect, it } from 'vitest';
import { directionToTile } from '../../src/scenes/overworld/questDirection';

describe('directionToTile', () => {
  it('points to the dominant screen direction', () => {
    expect(directionToTile([5, 5], [9, 6])).toBe('right');
    expect(directionToTile([5, 5], [4, 1])).toBe('up');
    expect(directionToTile([5, 5], [2, 5])).toBe('left');
    expect(directionToTile([5, 5], [5, 8])).toBe('down');
  });
  it('does not point anywhere when already at the target', () => {
    expect(directionToTile([5, 5], [5, 5])).toBeNull();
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
  it('does not direct the player through a closed gate', () => {
    expect(nextRegionGate('a', ['c'], [gates[2]!])).toBeNull();
  });
});
