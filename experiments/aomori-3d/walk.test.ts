import { expect, test } from 'vitest';
import { height, level } from './field';
import { STEP_DURATION_MS } from '../../src/core/world/playerLocomotion';
import { Walk, canStep, start, nextTile, worldDirection, Orbit } from './walk';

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
  expect(walk.tile.x).toBe(start.x + 1);
  expect(walk.position().x).toBeCloseTo(start.x + 1.25);
  walk.advance(STEP_DURATION_MS - 40);
  expect(walk.position().x).toBe(start.x + 2);
  expect(walk.moving).toBe(false);
});

test('上下左右どの入力も一度に一マス進む', () => {
  for (const direction of ['north', 'south', 'east', 'west'] as const) {
    const target = nextTile(start, direction);
    expect(Math.abs(target.x - start.x) + Math.abs(target.z - start.z)).toBe(1);
    expect(canStep(start, target)).toBe(true);
  }
  expect(canStep(start, { x: start.x + 1, z: start.z + 1 })).toBe(false);
  expect(canStep(start, { x: start.x + 2, z: start.z })).toBe(false);
});

test('歩いている間に別の方向を押しても角を斜めに抜けない', () => {
  const walk = new Walk();
  walk.begin('west');
  walk.advance(STEP_DURATION_MS / 2);
  walk.begin('north');
  expect(walk.position()).toEqual({ x: start.x - 0.5, y: height(start.x, start.z), z: start.z });
  walk.advance(STEP_DURATION_MS / 2);
  expect(walk.tile).toEqual({ x: start.x - 1, z: start.z });
  expect(walk.moving).toBe(false);
});

test('南の3列の階段と東西の坂は往復でき、隣の段差は飛び降りられない', () => {
  for (const x of [64, 65, 66])
    for (let z = 73; z < 77; z++) {
      const a = { x, z },
        b = { x, z: z + 1 };
      expect(level(x, z)).toBe(77 - z);
      expect(canStep(a, b) && canStep(b, a)).toBe(true);
    }
  for (const z of [67, 68])
    for (let x = 56; x < 71; x++) {
      const a = { x, z },
        b = { x: x + 1, z };
      expect(canStep(a, b) && canStep(b, a)).toBe(true);
    }
  expect(canStep({ x: 63, z: 73 }, { x: 63, z: 74 })).toBe(false);
  expect(canStep({ x: 61, z: 66 }, { x: 61, z: 65 })).toBe(false);
});
