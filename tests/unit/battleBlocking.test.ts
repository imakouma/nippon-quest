import { expect, it } from 'vitest';
import {
  battleBlocking,
  bladeMotion,
  bladeTrail,
  strikes,
} from '../../src/rendering/orchardBattle/battleBlocking';
import { trainer, far } from '../../src/rendering/orchardBattle/direction';

it('keeps the moving frame rate through the last rendered stride and interrupted steps', () => {
  const path = battleBlocking(true);
  expect(path.moving(0, false)).toBe(false);
  path.enter(250);
  expect(path.moving(200, false)).toBe(true);
  expect(path.moving(900, false)).toBe(true);
  expect(path.moving(900, true)).toBe(false);
  expect(path.moving(1050, false)).toBe(false);
  path.step(true, 1100);
  expect(path.moving(1150, false)).toBe(true);
  expect(path.moving(1150, true)).toBe(false);
  path.step(false, 1160);
  expect(path.moving(1279, false)).toBe(true);
  expect(path.moving(1280, false)).toBe(false);
  path.step(false, 1300);
  expect(path.moving(1300, false)).toBe(false);
  path.step(true, 1350);
  path.reset();
  expect(path.moving(1350, false)).toBe(false);
});

it('moves in with the opening walk, steps to command, then turns and leaves the field', () => {
  const path = battleBlocking(true);
  expect(path.at(0, false).hero).toBeLessThan(-4);
  path.enter(250);
  expect(path.at(500, false).hero).toBeLessThan(0);
  expect(path.at(900, false).hero).toBeCloseTo(0);
  expect(path.at(900, false).partner).toBeLessThan(0);
  expect(path.at(1050, false).partner).toBeCloseTo(0);
  path.step(true, 1100);
  expect(path.at(1160, false).step).toBeCloseTo(0.5);
  path.step(false, 1160);
  expect(path.at(1160, false).step).toBeCloseTo(0.5);
  expect(path.at(1280, false).step).toBeCloseTo(0);
  path.leave(0.5);
  expect(path.at(1500, false).turn).toBeLessThan(-2);
  expect(path.at(1500, false).partner).toBeLessThan(0);
  for (const offset of [
    path.at(1500, true).hero,
    path.at(1500, true).partner,
    path.at(1500, true).turn,
    path.at(1500, true).step,
  ])
    expect(offset).toBeCloseTo(0);
  path.leave(1);
  expect(path.at(1800, false).hero).toBeLessThan(-9);
  path.reset();
  expect(path.at(2000, false).hero).toBeCloseTo(0);
});

it('gives each normal attack a distinct trajectory and trail at the existing 5/8 impact', () => {
  const positions = new Set<string>(),
    trails = new Set<string>();
  for (const kind of strikes) {
    const at = bladeMotion(kind, 0.625);
    const distance = Math.hypot(trainer[0] - far[0], trainer[2] - far[2]);
    expect((1 - at.advance) * distance).toBeGreaterThan(1.6);
    expect((1 - at.advance) * distance).toBeLessThan(2.6);
    positions.add(JSON.stringify(at));
    const trail = bladeTrail(kind);
    expect(trail.vertices.length).toBeGreaterThan(0);
    expect(trail.vertices.every(Number.isFinite)).toBe(true);
    trails.add(JSON.stringify(trail.vertices));
    for (const p of [-1, 0, 1]) expect(bladeMotion(kind, p)).toMatchObject({ advance: 0, lift: 0, trail: 0 });
  }
  expect(positions.size).toBe(5);
  expect(trails.size).toBe(5);
  expect(bladeMotion('jump', 0.45).lift).toBeGreaterThan(1.2);
  expect(bladeMotion('spin', 0.5).turn).toBeGreaterThan(2);
  expect(bladeMotion('cross', 0.48).trail).toBeGreaterThan(0.8);
  expect(bladeMotion('slash', 0.48).trail).toBeCloseTo(0);
});
