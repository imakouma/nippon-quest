import { expect, test } from 'vitest';
import { FieldInput, swipeTurn } from './input';
import { Orbit, Walk } from './walk';

test('スティックの短いタップも1歩だけ進み、倒し続けると入力が続く', () => {
  const input = new FieldInput(new Orbit());
  input.stick('right');
  input.stick(null);
  expect(input.next()).toBe('east');
  expect(input.next()).toBeUndefined();
  input.stick('down');
  expect(input.next()).toBe('south');
  expect(input.next()).toBe('south');
  input.stick(null);
  expect(input.next()).toBeUndefined();
});

test('視点回転中は歩かず、メニューを開くと押しっぱなしと次の一歩を解除する', () => {
  const orbit = new Orbit();
  const input = new FieldInput(orbit);
  orbit.turn(1);
  input.stick('up');
  expect(input.next()).toBeUndefined();
  orbit.advance(500);
  expect(input.next()).toBe('west');
  input.key('ArrowRight', true);
  input.reset();
  expect(input.next()).toBeUndefined();
  const walk = new Walk();
  walk.advance(20, input.next);
  expect(walk.moving).toBe(false);
});

test('短いタップや縦のドラッグでは回転せず、横スワイプで90度回す', () => {
  expect(swipeTurn(-16, 2)).toBe(0);
  expect(swipeTurn(98, 115)).toBe(0);
  expect(swipeTurn(-92, 15)).toBe(1);
  expect(swipeTurn(74, -4)).toBe(-1);
});
