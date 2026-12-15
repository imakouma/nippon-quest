import { expect, it } from 'vitest';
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
      expect(y).toBeLessThan(0.83);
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
  expect(actionPose(0.625, true, false, true).advance).toBeCloseTo(0.734);
  expect(actionPose(0.5, true, false, true).travel).toBe(-1);
  expect(actionPose(1, true, false, true).advance).toBe(0);
  expect(actionPose(0.625, true, false, false).advance).toBeLessThan(0.15);
});
