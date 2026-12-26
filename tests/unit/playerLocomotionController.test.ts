import { describe, expect, it } from 'vitest';
import { PlayerLocomotionController } from '../../src/scenes/overworld/playerLocomotionController';

const sprite = () => ({
  active: true,
  x: 0,
  y: 0,
  data: new Map<string, unknown>(),
  texture: { key: 'hero' },
  setTexture(key: string) {
    this.texture.key = key;
    return this;
  },
  setFrame() {
    return this;
  },
  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  },
  setDepth() {
    return this;
  },
  setData(key: string, value: unknown) {
    this.data.set(key, value);
    return this;
  },
});

const shadow = () => ({
  x: 0,
  y: 0,
  data: new Map<string, unknown>(),
  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  },
  setScale() {
    return this;
  },
  setData(key: string, value: unknown) {
    this.data.set(key, value);
    return this;
  },
});

describe('PlayerLocomotionController', () => {
  it('delivers one foot plant and one arrival for one completed tile step', () => {
    const controller = new PlayerLocomotionController(
      sprite() as never,
      shadow() as never,
      16,
      'right',
      { x: 2, y: 3 },
      'hero',
    );

    expect(
      controller.dispatch({
        type: 'step',
        direction: 'right',
        from: { x: 2, y: 3 },
        to: { x: 3, y: 3 },
      }),
    ).toHaveLength(1);
    expect(controller.advance(80)).toEqual([]);
    expect(controller.advance(80).map((event) => event.type)).toEqual(['footPlanted', 'stepCompleted']);
    expect(controller.advance(160)).toEqual([]);
    expect(controller.tile()).toEqual([3, 3]);
  });

  it('alternates the 3D walk phase across tile boundaries, even with an idle frame', () => {
    const controller = new PlayerLocomotionController(
      sprite() as never,
      shadow() as never,
      16,
      'right',
      { x: 2, y: 3 },
      'hero',
    );
    for (let step = 0; step < 2; step++) {
      controller.dispatch({
        type: 'step',
        direction: 'right',
        from: { x: 2 + step, y: 3 },
        to: { x: 3 + step, y: 3 },
      });
      controller.advance(80);
      expect(controller.stepProgress).toBe(0.5);
      expect(Math.sin(controller.walkPhase)).toBeCloseTo(step === 0 ? 1 : -1);
      controller.advance(80);
      expect(Math.cos(controller.walkPhase)).toBeCloseTo(step === 0 ? -1 : 1);
    }
  });

  it('keeps the tracked foot position still during repeated wall bumps but follows real steps', () => {
    const player = sprite();
    const controller = new PlayerLocomotionController(
      player as never,
      shadow() as never,
      16,
      'down',
      { x: 2, y: 3 },
      'hero',
    );
    const target = controller.cameraTarget;
    for (let repeat = 0; repeat < 3; repeat++) {
      controller.dispatch({ type: 'bump', direction: 'down' });
      controller.advance(16);
      expect([player.x, player.y]).toEqual([40, 56]);
      expect(target).toEqual({ x: 40, y: 56 });
      controller.advance(160);
    }
    controller.dispatch({ type: 'step', direction: 'down', from: { x: 2, y: 3 }, to: { x: 2, y: 4 } });
    controller.advance(80);
    expect(target).toEqual({ x: 40, y: 64 });
    controller.advance(80);
    expect(target).toEqual({ x: 40, y: 72 });
  });

  it('interpolates one shared terrain height for the player and shadow while stepping', () => {
    const player = sprite();
    const playerShadow = shadow();
    const controller = new PlayerLocomotionController(
      player as never,
      playerShadow as never,
      16,
      'down',
      { x: 1, y: 73 },
      'hero',
      (_x, y) => (y === 73 ? 4 : y === 74 ? 3 : 0),
    );

    expect(playerShadow.y).toBe(73 * 16 + 8 - 4 * 4 + 6);
    expect(player.data.get('fieldElevation')).toBe(4);
    controller.dispatch({
      type: 'step',
      direction: 'down',
      from: { x: 1, y: 73 },
      to: { x: 1, y: 74 },
    });
    controller.advance(80);
    expect(playerShadow.y).toBe(73.5 * 16 + 8 - 3.5 * 4 + 6);
    expect(player.data.get('fieldElevation')).toBe(3.5);
    controller.advance(80);
    expect(playerShadow.y).toBe(74 * 16 + 8 - 3 * 4 + 6);
  });
});
