import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';

it('plants one boot while the opposite knee folds and swings through, then swaps legs', () => {
  const { root, animate } = createHaru();
  const joint = (name: string) => root.getObjectByName(name)!;
  const sole = (side: string) => new Box3().setFromObject(joint(side + 'Ankle'), true).min.y;
  for (let i = 0; i < 64; i++) {
    const phase = (i * Math.PI) / 32;
    animate(0.2 + i * 0.005, phase, true);
    root.updateMatrixWorld(true);
    const left = sole('left');
    const right = sole('right');
    expect(Math.abs(Math.min(left, right))).toBeLessThan(0.005);
    if (i === 0 || i === 32) {
      const swing = i === 0 ? 'left' : 'right';
      const support = i === 0 ? 'right' : 'left';
      expect(sole(swing)).toBeGreaterThan(0.05);
      expect(joint(swing + 'Knee').rotation.x).toBeGreaterThan(joint(support + 'Knee').rotation.x + 0.4);
    }
    if (i === 16 || i === 48) {
      const front = i === 16 ? 'left' : 'right';
      const back = i === 16 ? 'right' : 'left';
      const depth = (name: string) => joint(name).getWorldPosition(new Vector3()).z;
      expect(depth(front + 'Ankle')).toBeGreaterThan(depth(back + 'Ankle') + 0.4);
      expect(depth(front + 'Elbow')).toBeLessThan(depth(back + 'Elbow'));
      expect(joint(back + 'Elbow').rotation.x).toBeLessThan(joint(front + 'Elbow').rotation.x);
    }
  }
});

it('eases into a stride, holds it between tiles and settles when movement stops', () => {
  const { root, animate } = createHaru();
  const knee = () => root.getObjectByName('leftKnee')!.rotation.x;
  animate(1, 0, false);
  animate(1.016, 0, true);
  const start = knee();
  animate(1.1, 0, true);
  const moving = knee();
  expect(moving).toBeGreaterThan(start);
  animate(1.116, 0, false);
  expect(knee()).toBeCloseTo(moving);
  animate(1.17, 0, false);
  expect(knee()).toBeLessThan(moving);
  expect(knee()).toBeGreaterThan(0);
  animate(1.35, 0, false);
  expect(knee()).toBeCloseTo(0);
});

it('keeps the boot planted near the middle of the supporting step', () => {
  const { root, animate } = createHaru();
  const foot = root.getObjectByName('rightAnkle')!;
  const samples = [-0.1, 0, 0.1].map((distance) => {
    root.position.z = distance;
    animate(1 + distance * 0.16, distance * Math.PI, true);
    return foot.getWorldPosition(new Vector3()).z;
  });
  expect(Math.max(...samples) - Math.min(...samples)).toBeLessThan(0.012);
});
