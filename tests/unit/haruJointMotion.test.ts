import { Matrix4, Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { bindHaru, haruPose } from '../../src/rendering/orchardBattle/haruPose';
import { customHero } from '../../src/rendering/orchardBattle/customHero';
import { battleMotion, restFrame as idle } from '../../src/rendering/orchardBattle/motion';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';
import { HARU_SAMPLE_OUTFIT } from '../../src/shared/haruEquipmentPreview';

it.each([0, 1, 2, 3])('keeps raised equipment clear of the face for body %i', (bodyType) => {
  for (const weapon of ['common-mikazuki-no-yumi', 'common-kaze-no-ogi']) {
    const actor = createHaru({ ...HARU_APPEARANCE, bodyType, equipment: { weapon } });
    actor.root.updateMatrixWorld(true);
    const { ids, skeleton } = bindHaru(actor.root, actor.joints);
    const pose = haruPose(skeleton);
    const { head, limbs } = actor.joints;
    const wrist = limbs.find((l) => l.side < 0)!.arm.wrist;
    const held = actor.root.getObjectByName(weapon) as Mesh;
    const positions = held.geometry.getAttribute('position');
    const point = new Vector3();
    let closest = Infinity;
    for (const amount of [0.5, 0.75, 0.9, 1]) {
      for (const [victory, level] of [
        [amount, 0],
        [0, amount],
        [1, amount],
      ] as const) {
        const palette = pose({ ...idle, victory, level });
        const toHead = new Matrix4()
          .fromArray(palette, ids.get(head)! * 16)
          .multiply(head.matrixWorld)
          .invert()
          .multiply(new Matrix4().fromArray(palette, ids.get(wrist)! * 16))
          .multiply(held.matrixWorld);
        // Invert the rounded cheek profile in face.ts, in head-local units.
        for (let i = 0; i < positions.count; i++) {
          const { x, y, z } = point.fromBufferAttribute(positions, i).applyMatrix4(toHead);
          const cheek = Math.max(0, (18 - y) / 75) ** 2;
          closest = Math.min(
            closest,
            Math.hypot(x / (78 + 10 * cheek), (y - 18) / 75, (z - 5 - 18 * cheek) / 75),
          );
        }
      }
    }
    actor.dispose();
    expect(closest, weapon).toBeGreaterThan(1);
  }
});

it('keeps the Jomon pendant on the coat when the head turns', () => {
  const head = 'aomori-jomon-kubikazari';
  const actor = createHaru({ ...HARU_APPEARANCE, equipment: { head } });
  const pendant = actor.root.getObjectByName(head)!;
  const at = new Vector3();
  for (const t of [1, 1.06, 1.12]) {
    actor.animate(t, t * 9, true, t === 1 ? 0 : Math.PI / 2);
    actor.root.updateMatrixWorld(true);
    const point = actor.joints.waist.worldToLocal(pendant.localToWorld(new Vector3(0, -139, 63)));
    if (t === 1) at.copy(point);
    expect(point.distanceTo(at)).toBeLessThan(0.001);
    expect(pendant.parent).not.toBe(actor.joints.head);
  }
  actor.dispose();
});

it('keeps the grip fixed to the palm through arm swing, turns and the last step', () => {
  const weapon = 'common-renshu-no-bou';
  const actor = createHaru({ ...HARU_APPEARANCE, equipment: { weapon } });
  const wrist = actor.root.getObjectByName('rightWrist')!;
  const blade = actor.root.getObjectByName(weapon)!;
  expect(wrist).toBeDefined();
  expect(wrist.parent?.name).toBe('rightElbow');
  expect(blade.parent === wrist).toBe(true);
  const grip = blade.position.clone();
  actor.animate(1, 0, true);
  const rest = wrist.rotation.x;
  actor.animate(1.08, Math.PI, true, Math.PI / 2);
  expect(Math.abs(wrist.rotation.x - rest)).toBeGreaterThan(0.1);
  const swing = wrist.rotation.x;
  actor.animate(1.096, 0, false, Math.PI / 2);
  expect(wrist.rotation.x).toBeCloseTo(swing);
  actor.animate(1.4, 0, false, Math.PI / 2);
  expect(wrist.rotation.x).toBeCloseTo(0);
  expect(blade.position.equals(grip)).toBe(true);
  actor.dispose();
});

it.each([0, 1, 2, 3])(
  'binds the equipped arms and keeps a supporting foot in battle for body %i',
  (bodyType) => {
    const look = { ...HARU_APPEARANCE, bodyType, equipment: HARU_SAMPLE_OUTFIT };
    const { vertices, rig } = customHero(look);
    if (!rig) throw Error('Missing battle rig');
    expect(rig.joints).toHaveLength(vertices.length / 9);
    const actor = createHaru(look);
    const bones = new Map<string, number>();
    let count = 0;
    actor.root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      if (o.name) bones.set(o.name, rig.joints[count]!);
      count += o.geometry.getAttribute('position').count;
    });
    actor.dispose();
    const wrist = bones.get('rightWrist')!;
    expect(wrist).toBeGreaterThan(0);
    expect(bones.get(look.equipment.weapon)).toBe(wrist);
    expect(bones.get('rightElbow')).not.toBe(wrist);
    expect(bones.get('leftWrist')).not.toBe(wrist);
    const jointIds = new Set(rig.joints);
    expect(jointIds.has(0)).toBe(false);
    expect(jointIds.size).toBeGreaterThanOrEqual(14);
    const soles: number[] = [];
    for (let i = 0; i < rig.joints.length; i++) if (vertices[i * 9 + 1]! < 0.0001) soles.push(i);
    expect(soles.length).toBeGreaterThan(0);
    const point = new Vector3();
    const matrix = new Matrix4();
    const poses = new Set<string>();
    for (const action of [
      'windup',
      'strike',
      'cast',
      'guard',
      'hurt',
      'dodge',
      'down',
      'victory',
      'enter',
      'level',
      'command',
      'moving',
    ] as const) {
      const palette = rig.pose({ ...idle, [action]: 1 });
      expect(palette.every(Number.isFinite)).toBe(true);
      expect(palette.length).toBeLessThanOrEqual(32 * 16);
      expect(Math.max(...jointIds) * 16).toBeLessThan(palette.length);
      poses.add(palette.slice(16 * wrist, 16 * (wrist + 1)).join());
      let floor = Infinity;
      for (const index of soles) {
        matrix.fromArray(palette, 16 * rig.joints[index]!);
        floor = Math.min(floor, point.fromArray(vertices, index * 9).applyMatrix4(matrix).y);
      }
      expect(Math.abs(floor), action).toBeLessThan(0.005);
    }
    expect(poses.size).toBe(12);
    const grip = new Vector3().fromArray(vertices, rig.joints.indexOf(wrist) * 9);
    const hand = (frame: typeof idle) =>
      grip.clone().applyMatrix4(matrix.fromArray(rig.pose(frame), 16 * wrist));
    expect(hand(battleMotion(0.625, 'strike')).z).toBeGreaterThan(hand(battleMotion(0.25, 'strike')).z + 0.2);
    expect(hand({ ...idle, victory: 1 }).y).toBeGreaterThan(hand(idle).y + 0.35);
    const still = rig.pose({ ...idle, still: true, strike: 1 });
    for (const id of jointIds) expect(matrix.fromArray(still, id * 16).equals(new Matrix4())).toBe(true);
  },
);
