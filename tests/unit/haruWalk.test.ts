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

it('keeps the gaze close to level and lowers the chin a little with each step', () => {
  const { root, animate } = createHaru();
  const head = root.getObjectByName('head')!;
  const gaze = () => head.getWorldDirection(new Vector3());
  const idle = gaze().y;
  expect(Math.abs(idle)).toBeLessThan(0.095);
  const pitch: number[] = [];
  for (let i = 0; i < 32; i++) {
    animate(1 + i * 0.01, (i * Math.PI) / 16, true);
    const forward = gaze();
    expect(forward.z).toBeGreaterThan(0.99);
    pitch.push(forward.y);
  }
  expect(Math.max(...pitch.map(Math.abs))).toBeLessThan(0.095);
  expect((Math.max(...pitch) + Math.min(...pitch)) / 2).toBeLessThan(idle - 0.01);
  expect(Math.max(...pitch) - Math.min(...pitch)).toBeGreaterThan(0.025);
  animate(2, 0, false);
  animate(2.3, 0, false);
  expect(Math.abs(gaze().y)).toBeLessThan(0.095);
});

it('turns the head slightly ahead of the shoulders and settles when facing the new path', () => {
  const { root, animate } = createHaru();
  const head = root.getObjectByName('head')!;
  animate(1, 0, false, 0);
  animate(1.04, 0, false, Math.PI / 2);
  const direction = head.getWorldDirection(new Vector3());
  const lead = Math.atan2(direction.x, direction.z) - root.rotation.y;
  expect(lead).toBeGreaterThan(0.04);
  expect(lead).toBeLessThan(0.26);
  for (let i = 1; i <= 24; i++) animate(1.04 + i / 60, 0, false, Math.PI / 2);
  expect(head.getWorldDirection(new Vector3()).x).toBeGreaterThan(0.99);
  expect(Math.abs(head.rotation.y)).toBeLessThan(0.001);
});

it('takes the short turn across north without twisting the neck', () => {
  const { root, animate } = createHaru();
  const head = root.getObjectByName('head')!;
  animate(1, 0, false, Math.PI - 0.1);
  animate(1.016, 0, false, -Math.PI + 0.1);
  expect(root.rotation.y).toBeGreaterThan(Math.PI - 0.1);
  expect(head.rotation.y).toBeGreaterThan(0);
  expect(head.rotation.y).toBeLessThan(0.1);
});
