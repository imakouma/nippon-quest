import { Box3, type Object3D, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createTownResident } from '../../experiments/aomori-3d/townResident';
import { createMichiru } from '../../src/rendering/aomoriAvatar/michiru';

const sides = ['left', 'right'];
function joints(root: Object3D) {
  return sides.flatMap((side) =>
    ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle'].map((joint) => {
      const bone = root.getObjectByName(side + joint);
      if (!bone) throw new Error('missing ' + side + joint);
      return bone;
    }),
  );
}

test('Michiru banks into turns and tucks her legs without changing the camera pose', () => {
  const { root, animate } = createMichiru();
  root.rotation.set(0.33, -0.55, 0);
  const pose = root.quaternion.clone();
  const bones = joints(root);
  animate(0);
  const rest = bones.map((bone) => bone.quaternion.clone());
  for (let i = 1; i <= 20; i++) animate(i / 60, true, false, 0.7);
  expect(root.quaternion.equals(pose)).toBe(true);
  for (const [i, bone] of bones.entries()) {
    expect(bone.quaternion.angleTo(rest[i]!), bone.name).toBeGreaterThan(0.01);
  }
  animate(1, true, true, 1);
  const still = bones.map((bone) => bone.getWorldPosition(new Vector3()));
  animate(2, false, true, -1);
  expect(bones.map((bone) => bone.getWorldPosition(new Vector3()))).toEqual(still);
});

test.each([
  'ferry',
  'story-kanae',
  'story-shiori',
  'story-riku',
  'story-child',
  'story-grower',
  'npc_talk_1',
  'npc_talk_2',
  'npc_talk_3',
  'npc_talk_4',
  'npc-aomori-shop',
  'npc-aomori-inn',
  'npc-aomori-smith',
  'npc-aomori-board',
  'npc-aomori-dex',
  'npc-aomori-arena',
  'npc_barber',
  'npc-review-exchange',
  'npc-iwate-shop',
  'npc-yamagata-shop',
])('%s plants alternating soles and greets Haru at rest', (id) => {
  const { root, animate } = createTownResident(id);
  joints(root);
  const feet = sides.map((side) => root.getObjectByName(side + 'Ankle')!);
  const elbow = root.getObjectByName('rightElbow')!;
  const wrist = root.getObjectByName('rightWrist')!;
  const lifted = [0, 0];
  for (let i = 0; i <= 48; i++) {
    root.position.z = i / 48;
    animate(i / 48, i / 48, true);
    root.updateMatrixWorld();
    const heights = feet.map((foot) => new Box3().setFromObject(foot, true).min.y);
    expect(Math.min(...heights)).toBeCloseTo(0, 5);
    const planted = Math.round(i / 16);
    expect(feet[planted % 2 ? 0 : 1]!.getWorldPosition(new Vector3()).z).toBeCloseTo(planted / 3, 5);
    heights.forEach((height, j) => {
      lifted[j] = Math.max(height, lifted[j]!);
    });
  }
  expect(Math.min(...lifted)).toBeGreaterThan(0.05);
  for (let i = 1; i <= 30; i++) animate(1 + i / 30, 0, false);
  const neutral = [elbow.quaternion.clone(), wrist.quaternion.clone()];
  for (let i = 1; i <= 12; i++) animate(2 + i / 30, 0, false, 0, false, true);
  expect(neutral[0]!.angleTo(elbow.quaternion)).toBeGreaterThan(0.3);
  expect(neutral[1]!.angleTo(wrist.quaternion)).toBeGreaterThan(0.12);
  for (let i = 13; i <= 70; i++) animate(2 + i / 30, 0, false, 0, false, true);
  expect(neutral[0]!.angleTo(elbow.quaternion)).toBeLessThan(0.16);
  animate(5, 0, true, Math.PI, true);
  expect(root.rotation.y).toBe(Math.PI);
  expect(elbow.quaternion.angleTo(wrist.quaternion)).toBeLessThan(0.2);
});

test.each([0, -Math.PI / 2, Math.PI / 2, Math.PI])(
  'walking at %f radians keeps the support heel fixed even for negative travel',
  (heading) => {
    const { root, animate } = createTownResident('npc_talk_2');
    const x = Math.round(Math.sin(heading)),
      z = Math.round(Math.cos(heading));
    for (let i = 0; i < 24; i++) {
      root.position.set(10 + (i / 24) * x, 0, 10 + (i / 24) * z);
      animate(i / 30, root.position.x * x + root.position.z * z, true, heading);
      const plant = Math.round(i / 8);
      const ankle = root.getObjectByName(plant % 2 ? 'leftAnkle' : 'rightAnkle')!;
      const foot = ankle.getWorldPosition(new Vector3());
      expect((foot.x - 10) * x + (foot.z - 10) * z).toBeCloseTo(plant / 3, 5);
    }
  },
);
