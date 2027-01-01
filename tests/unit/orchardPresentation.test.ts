import { expect, it, vi } from 'vitest';
import * as gpu from '../../src/rendering/orchardBattle/renderer';
import * as scenery from '../../src/rendering/orchardBattle/grounds';
import { stage } from '../../src/rendering/orchardBattle/stage';
import { actionPose, battleView, near, far, trainer } from '../../src/rendering/orchardBattle/direction';
import { projectPoint } from '../../src/rendering/orchardBattle/geometry';

it('keeps trainer, active companion and enemy in the opening shot on landscape, desktop and portrait', () => {
  for (const ratio of [2.16, 16 / 9, 950 / 850, 0.59, 0.46]) {
    const view = battleView(ratio, 0, 0, 0);
    const points = [trainer, near, far].map((p) => projectPoint(view, p, ratio));
    const [boy, pal, rival] = points;
    for (const [x, y] of points) {
      expect(x).toBeGreaterThan(0.045);
      expect(x).toBeLessThan(0.93);
      expect(y).toBeLessThan(0.68);
    }
    expect(boy![0]).toBeLessThan(pal![0] - 0.11);
    expect(pal![0]).toBeLessThan(rival![0] - 0.17);
    expect(pal![1]).toBeGreaterThan(rival![1] + 0.1);
  }
});
it('frames the handoff between moves without recoiling on a guard or miss', () => {
  expect(actionPose(0.74, false, false).impact).toBe(0);
  expect(actionPose(0.74, true, false).impact).toBeGreaterThan(0);
  expect(actionPose(0.4, false, true).travel).toBe(-1);
  expect(actionPose(0.4, true, false).travel).toBeGreaterThan(0);
  expect(actionPose(1, true, false).impact).toBe(0);
});

it('keeps the left edge of the trainer in view as the standby camera sways', () => {
  for (const ratio of [0.48, 0.8, 1, 1.12, 1.25, 1.4, 1.51, 1.7, 2.16]) {
    for (const time of [0, 5, 10, 15]) {
      const view = battleView(ratio, 0, 0, time);
      const [x] = projectPoint(view, [trainer[0] - 0.8, 2.32, trainer[2] + 0.25], ratio);
      expect(x, `ratio ${ratio}, t=${time}`).toBeGreaterThan(0.016);
    }
  }
});
it('moves a tackling actor into contact at the hit cue and back without a projectile', () => {
  const span = Math.hypot(far[0] - near[0], far[2] - near[2]);
  expect(span * (1 - actionPose(0.625, true, false, true).advance)).toBeCloseTo(2.11);
  expect(actionPose(0.5, true, false, true).travel).toBe(-1);
  expect(actionPose(1, true, false, true).advance).toBe(0);
  expect(actionPose(0.625, true, false, false).advance).toBeLessThan(0.15);
});

it('leaves room between the trainer, companion and opponent on the field', () => {
  expect(Math.hypot(near[0] - trainer[0], near[2] - trainer[2])).toBeGreaterThan(3.3);
  expect(Math.hypot(far[0] - near[0], far[2] - near[2])).toBeGreaterThan(9);
});

it('keeps the first camera drag active when a second finger moves and lifts', () => {
  let frame!: FrameRequestCallback;
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => (frame = callback));
  const draw = vi.fn<NonNullable<ReturnType<typeof gpu.renderer>>['draw']>(() => () => [0, 0] as const);
  vi.spyOn(gpu, 'renderer').mockReturnValue({ upload: () => ({ vao: {}, count: 0 }), draw });
  vi.spyOn(scenery, 'grounds').mockReturnValue([]);
  try {
    const canvas = {
      clientWidth: 960,
      clientHeight: 540,
      getBoundingClientRect: () => ({ width: 960 }),
      setPointerCapture: vi.fn(),
    } as unknown as HTMLCanvasElement;
    const hud = { style: { setProperty: vi.fn() } } as unknown as HTMLElement;
    stage(canvas, undefined, {
      hud,
      kind: 'farm',
      enemy: 'aomori-ringoron',
      party: [],
      active: 0,
      fainted: [],
    });
    const touch = (pointerId: number, clientX: number) =>
      ({ pointerId, clientX, clientY: 150, button: 0 }) as PointerEvent;
    canvas.onpointerdown!(touch(1, 100));
    canvas.onpointermove!(touch(1, 150));
    frame(100);
    const firstView = draw.mock.lastCall![1];
    canvas.onpointerdown!(touch(2, 350));
    canvas.onpointermove!(touch(2, 420));
    frame(200);
    expect(draw.mock.lastCall![1]).toEqual(firstView);
    canvas.onlostpointercapture!(touch(2, 420));
    canvas.onpointermove!(touch(1, 180));
    frame(300);
    const continuedView = draw.mock.lastCall![1];
    expect(continuedView).not.toEqual(firstView);
    canvas.onlostpointercapture!(touch(1, 180));
    canvas.onpointermove!(touch(1, 210));
    frame(400);
    expect(draw.mock.lastCall![1]).toEqual(continuedView);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it('keeps the full party in sync on swaps, knockouts and restart without zooming on attacks', async () => {
  let frame!: FrameRequestCallback;
  let now = 100;
  const hud = { style: { setProperty: vi.fn() } };
  vi.stubGlobal('document', { querySelector: () => hud });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => (frame = cb));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const draw = vi.fn<NonNullable<ReturnType<typeof gpu.renderer>>['draw']>(() => () => [0, 0] as const);
  vi.spyOn(gpu, 'renderer').mockReturnValue({ upload: () => ({ vao: {}, count: 0 }), draw });
  try {
    const canvas = { clientWidth: 960, clientHeight: 540 } as HTMLCanvasElement;
    const field = stage(canvas, { style: {}, hidden: true } as HTMLElement)!;
    frame(now);
    const models = () => draw.mock.lastCall![0].filter((object) => object.material === 2);
    // Trainer, three distinct companions, and the opponent.
    const opening = models();
    expect(opening).toHaveLength(5);
    // HP labels follow the world positions of the trainer, lead, reserves and opponent.
    for (const slot of ['player', 'ally', 'left', 'right', 'enemy']) {
      for (const axis of ['x', 'y']) {
        expect(hud.style.setProperty).toHaveBeenCalledWith(
          '--' + slot + '-' + axis,
          expect.stringMatching(/px$/),
        );
      }
    }
    expect(new Set(opening.map((object) => object.mesh)).size).toBe(5);
    for (const [width, height] of [
      [390, 664],
      [320, 568],
      [664, 390],
      [1280, 720],
    ] as const) {
      const ratio = width / height;
      const view = battleView(ratio, 0, 0, 0, height);
      const [trainerSpot, lead, left, right, enemy] = opening.map((o) => projectPoint(view, o.origin, ratio));
      expect(left![0]).toBeGreaterThan(trainerSpot![0]);
      expect(right![0]).toBeLessThan(enemy![0]);
      expect(left![1]).toBeGreaterThan(lead![1]);
      expect(right![1]).toBeGreaterThan(lead![1]);
      if (width < height) expect(Math.max(left![1], right![1])).toBeLessThan(0.65);
    }
    const onSwap = vi.fn(() => field.reserves.slice());
    const swap = field.swap(1, false, onSwap);
    now += 355;
    frame(now);
    expect(onSwap).toHaveReturnedWith([0, 2]);
    now += 700;
    frame(now);
    await swap;
    expect(onSwap).toHaveBeenCalledTimes(1);
    expect(models()[1]!.mesh).toBe(opening[2]!.mesh);
    expect(new Set(models().map((object) => object.mesh))).toEqual(
      new Set(opening.map((object) => object.mesh)),
    );
    const replacement = field.swap(2, true);
    now += 700;
    frame(now);
    await replacement;
    expect(models()).toHaveLength(4);
    expect(models().map((object) => object.mesh)).not.toContain(opening[2]!.mesh);
    for (const [enemy, guard] of [
      [false, false],
      [true, false],
      [true, true],
    ] as const) {
      const action = field.attack(enemy, guard ? 0 : 4, undefined, guard, vi.fn());
      for (let i = 0; i < 4; i++) {
        now += 400;
        frame(now);
        expect(draw.mock.lastCall![1]).toEqual(battleView(16 / 9, 0, 0, now * 0.001));
      }
      await action;
    }
    field.reset();
    now += 100;
    frame(now);
    expect(models()).toHaveLength(5);
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
