import { expect, it } from 'vitest';
import { heroMotion } from '../../src/rendering/orchardBattle/stage';
import { customHero } from '../../src/rendering/orchardBattle/customHero';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';

it('3Dの勝利は右腕を上げて跳び、着地後も腕を保つ', () => {
  const pose = { state: 'victory', since: 100 } as const;
  expect(heroMotion(pose, 100, false).lift).toBe(0);
  expect(heroMotion(pose, 380, false).lift).toBeGreaterThan(0.2);
  const end = heroMotion(pose, 660, false);
  expect(end.lift).toBeCloseTo(0);
  expect(end.arm).toBeGreaterThan(1);
  expect(heroMotion(pose, 380, true).lift).toBe(0);
  const body = customHero(HARU_APPEARANCE);
  const win = customHero(HARU_APPEARANCE, 'victory');
  expect(win.vertices.some((v, i) => i % 9 === 1 && v > body.vertices[i]! + 0.2)).toBe(true);
});

it('3DのKOは320msで腰を落とし、再度待機すると立ち上がる', () => {
  const down = { state: 'knockout', since: 100 } as const;
  expect(heroMotion(down, 100, false).down).toBe(0);
  expect(heroMotion(down, 260, false).down).toBeCloseTo(0.5);
  expect(heroMotion(down, 420, false).down).toBe(1);
  expect(heroMotion(down, 101, true).down).toBe(1);
  const stand = customHero(HARU_APPEARANCE);
  const ko = customHero(HARU_APPEARANCE, 'knockout');
  const heights = (m: typeof stand) => m.vertices.filter((_, i) => i % 9 === 1);
  expect(ko.vertices.every(Number.isFinite)).toBe(true);
  expect(Math.min(...heights(ko))).toBeCloseTo(Math.min(...heights(stand)), 3);
  expect(Math.max(...heights(ko))).toBeLessThan(Math.max(...heights(stand)) - 0.1);
  expect(heroMotion({ state: 'idle', since: 430 }, 500, false).down).toBe(0);
});
