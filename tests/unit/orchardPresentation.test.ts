import { expect, it, vi } from 'vitest';
import * as gpu from '../../src/tools/orchardBattle/renderer';
import { stage } from '../../src/tools/orchardBattle/stage';
import { actionPose, battleView, near, far, trainer } from '../../src/tools/orchardBattle/direction';
import { projectPoint } from '../../src/tools/orchardBattle/geometry';

it('keeps all three characters in the opening shot on landscape, desktop and portrait', () => {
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

it('keeps the selected wide camera through attacks, counterattacks and guards', async () => {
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
    field.camera();
    frame(now);
    for (const [enemy, guard] of [
      [false, false],
      [true, false],
      [true, true],
    ] as const) {
      const action = field.attack(enemy, guard ? 0 : 4, undefined, guard, vi.fn());
      for (let i = 0; i < 4; i++) {
        now += 400;
        frame(now);
        expect(draw.mock.lastCall![1]).toEqual(battleView(16 / 9, 0.64, 1.75, now * 0.001));
      }
      await action;
    }
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
