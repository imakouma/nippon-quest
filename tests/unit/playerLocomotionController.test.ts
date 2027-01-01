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

describe('PlayerLocomotionController', () => {
  it('斜めの速さは縦横と同じで、向きは3Dの角度と保存用の4方向を分ける', () => {
    const controller = new PlayerLocomotionController(sprite() as never, 16, 'right', { x: 2, y: 3 }, 'hero');
    controller.dispatch({ type: 'step', direction: 'right', from: { x: 2, y: 3 }, to: { x: 3, y: 2 } });
    const half = 80 * Math.SQRT2;
    expect(controller.advance(half)).toEqual([]);
    expect(controller.fieldPosition).toMatchObject({ x: 2.5, y: 2.5 });
    expect(controller.tile()).toEqual([2, 3]);
    expect(controller.heading).toBeCloseTo((3 * Math.PI) / 4);
    expect(controller.advance(half).map((e) => e.type)).toEqual(['footPlanted', 'stepCompleted']);
    expect(controller.tile()).toEqual([3, 2]);
    expect(controller.facing).toBe('right');
    expect(controller.heading).toBeCloseTo((3 * Math.PI) / 4);
    controller.dispatch({ type: 'script', facing: 'left' });
    expect(controller.heading).toBeCloseTo(-Math.PI / 2);
  });

  it('delivers one foot plant and one arrival for one completed tile step', () => {
    const controller = new PlayerLocomotionController(sprite() as never, 16, 'right', { x: 2, y: 3 }, 'hero');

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
    const controller = new PlayerLocomotionController(sprite() as never, 16, 'right', { x: 2, y: 3 }, 'hero');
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
    const controller = new PlayerLocomotionController(player as never, 16, 'down', { x: 2, y: 3 }, 'hero');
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

  it('interpolates terrain height for the player and camera while stepping', () => {
    const player = sprite();
    const controller = new PlayerLocomotionController(
      player as never,
      16,
      'down',
      { x: 1, y: 73 },
      'hero',
      (_x, y) => (y === 73 ? 4 : y === 74 ? 3 : 0),
    );

    expect(controller.cameraTarget.y).toBe(73 * 16 + 8 - 4 * 4);
    expect(player.data.get('fieldElevation')).toBe(4);
    controller.dispatch({
      type: 'step',
      direction: 'down',
      from: { x: 1, y: 73 },
      to: { x: 1, y: 74 },
    });
    controller.advance(80);
    expect(controller.cameraTarget.y).toBe(73.5 * 16 + 8 - 3.5 * 4);
    expect(player.data.get('fieldElevation')).toBe(3.5);
    controller.advance(80);
    expect(controller.cameraTarget.y).toBe(74 * 16 + 8 - 3 * 4);
  });
});
