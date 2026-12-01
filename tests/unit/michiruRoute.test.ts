import { describe, expect, it } from 'vitest';
import { findMichiruRoute } from '../../src/scenes/overworld/michiruRoute';

describe('ミチルの案内経路', () => {
  it('壁を避けて目的地の隣まで行く', () => {
    const blocked = new Set(['1,0', '1,1']);
    const route = findMichiruRoute([0, 0], [3, 0], 5, 4, (x, y) => !blocked.has(`${x},${y}`));
    expect(route).not.toBeNull();
    expect(route!.some(([x, y]) => blocked.has(`${x},${y}`))).toBe(false);
    const end = route!.at(-1)!;
    expect(Math.abs(end[0] - 3) + Math.abs(end[1])).toBeLessThanOrEqual(1);
  });
  it('到達できない目的地には経路を作らない', () => {
    expect(findMichiruRoute([0, 0], [3, 3], 4, 4, (x) => x === 0)).toBeNull();
  });
  it('目的地に隣接しているときはその場で待つ', () => {
    expect(findMichiruRoute([2, 3], [2, 2], 5, 5, () => true)).toEqual([]);
  });
});
