import { expect, test } from 'vitest';
import { STEP_DURATION_MS } from '../../src/core/world/playerLocomotion';
import { Walk, canStep, start, nextTile, terrain, obstacles, worldDirection, Orbit } from './walk';

test('視点を回しても十字キーは画面基準で、4回で元に戻る', () => {
  expect([0, 1, 2, 3, 4].map((turns) => worldDirection('north', turns))).toEqual([
    'north',
    'west',
    'south',
    'east',
    'north',
  ]);
  expect(worldDirection('east', -1)).toBe('south');
  expect(worldDirection('south', 2)).toBe('north');
  expect(worldDirection('west', 5)).toBe('south');
});

test('視点は途中を滑らかに補間し、連続して回しても整数方向で止まる', () => {
  const view = new Orbit();
  view.turn(1);
  view.advance(150);
  expect(view.angle).toBeGreaterThan(0);
  expect(view.angle).toBeLessThan(Math.PI / 2);
  view.turn(1);
  view.advance(1000);
  expect(view.angle).toBeCloseTo(Math.PI);
  expect(view.turning).toBe(false);
  view.turn(1);
  view.advance(500);
  view.home();
  view.advance(500);
  expect(view.angle).toBeCloseTo(2 * Math.PI);
});

test('初期方向ではリセットで歩行を止めず、連打の途中でも近い方の北へ戻る', () => {
  const view = new Orbit();
  view.home();
  expect(view.turning).toBe(false);
  view.turn(1);
  view.advance(110);
  view.turn(1);
  view.turn(1);
  view.home();
  view.advance(440);
  expect(view.angle).toBeCloseTo(0);
});

test('連続歩行はフレームをまたいでも余った時間を次のマスに引き継ぐ', () => {
  const walk = new Walk();
  walk.begin('east');
  walk.advance(STEP_DURATION_MS + 40, () => 'east');
  expect(walk.tile.x).toBe(1);
  expect(walk.position().x).toBeCloseTo(1.25);
  walk.advance(STEP_DURATION_MS - 40);
  expect(walk.position().x).toBe(2);
  expect(walk.moving).toBe(false);
});

test('上下左右どの入力も一度に一マス進む', () => {
  for (const direction of ['north', 'south', 'east', 'west'] as const) {
    const target = nextTile(start, direction);
    expect(Math.abs(target.x - start.x) + Math.abs(target.z - start.z)).toBe(1);
    expect(canStep(start, target)).toBe(true);
  }
  expect(canStep(start, { x: 1, z: 1 })).toBe(false);
  expect(canStep(start, { x: 2, z: 0 })).toBe(false);
});

test('川は橋でだけ渡れる。崖と障害物は通れない', () => {
  expect(terrain(4, 0)).toBe('bridge');
  expect(terrain(4, 2)).toBe('water');
  expect(canStep({ x: 2, z: 2 }, { x: 3, z: 2 })).toBe(false);
  expect(canStep({ x: 4, z: 0 }, { x: 4, z: 1 })).toBe(false);
  expect(canStep({ x: 2, z: -4 }, { x: 2, z: -5 })).toBe(false);
  for (const point of obstacles) {
    expect(canStep({ x: point.x, z: point.z + 1 }, point)).toBe(false);
  }
  for (let x = 2; x < 8; x++) expect(canStep({ x, z: 0 }, { x: x + 1, z: 0 })).toBe(true);
});

test('歩いている間に別の方向を押しても角を斜めに抜けない', () => {
  const walk = new Walk();
  walk.begin('west');
  walk.advance(STEP_DURATION_MS / 2);
  walk.begin('north');
  expect(walk.position()).toEqual({ x: -0.5, y: 0, z: 0 });
  walk.advance(STEP_DURATION_MS / 2);
  expect(walk.tile).toEqual({ x: -1, z: 0 });
  expect(walk.moving).toBe(false);
});

test('階段で高台まで往復し、途中から横には抜けられない', () => {
  for (let z = -3; z > -7; z--) {
    const a = { x: -1, z };
    const b = nextTile(a, 'north');
    expect(canStep(a, b)).toBe(true);
    expect(canStep(b, a)).toBe(true);
  }
  expect(canStep({ x: -1, z: -4 }, { x: 0, z: -4 })).toBe(false);
  expect(canStep({ x: -1, z: -6 }, { x: 0, z: -6 })).toBe(false);
  expect(canStep({ x: 10, z: 0 }, { x: 11, z: 0 })).toBe(false);
});
