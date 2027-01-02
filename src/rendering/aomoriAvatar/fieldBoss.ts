import * as T from 'three';
import { battleModel } from '../orchardBattle/battleModel';

import { restFrame } from '../orchardBattle/motion';
import { speciesMotion } from '../orchardBattle/speciesMotion';

export function createFieldBoss(id: string) {
  const model = battleModel(id);
  if (!model) return;

  const data = new Float32Array(model.vertices);
  // Battle paint is stored in sRGB. Three lights vertex colors in linear space.
  const color = new T.Color();
  for (let i = 6; i < data.length; i += 9) {
    color.fromArray(data, i).convertSRGBToLinear().toArray(data, i);
  }
  const buffer = new T.InterleavedBuffer(data, 9);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3));
  geometry.setAttribute('color', new T.InterleavedBufferAttribute(buffer, 3, 6));
  geometry.setIndex(model.indices);
  const { joints, weights, pose } = model.rig!;
  geometry.setAttribute('skinIndex', new T.Uint8BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights!, 4, true));
  const boss = new T.SkinnedMesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  // The battle palette already contains the inverse bind transforms. Bones
  // stay in model space, even as the actor scales and turns on the map.
  const bones = Array.from({ length: pose(restFrame).length / 16 }, () => new T.Bone());
  boss.bindMode = T.DetachedBindMode;
  boss.bind(new T.Skeleton(bones), new T.Matrix4());
  const profile = speciesMotion(id);
  const state = { x: 0, z: 0, started: false, frame: { ...restFrame } };
  function animate(now: number, delta: number, still: boolean, follows: boolean) {
    const { frame } = state;
    const { x, z } = boss.position;
    const distance = state.started && follows ? Math.hypot(x - state.x, z - state.z) : 0;
    state.started = true;
    state.x = x;
    state.z = z;
    const dt = Math.min(0.1, delta / 1000);
    const travel = distance < 0.85 ? distance : 0;
    frame.time = now / 1000;
    frame.still = still;
    frame.moving = still
      ? 0
      : T.MathUtils.damp(
          frame.moving,
          Math.min(1, travel / Math.max(0.001, dt * 1.6)),
          travel > 0 ? 32 : 16,
          dt,
        );
    if (!still)
      frame.phase =
        (frame.phase + (travel * Math.PI * profile.speed) / (0.57 * profile.stride)) % (2 * Math.PI);
    const palette = pose(frame);
    for (let i = 0; i < bones.length; i++) bones[i]!.matrixWorld.fromArray(palette, 16 * i);
  }
  boss.castShadow = boss.receiveShadow = true;
  return Object.assign(boss, { animate });
}

const stance = new T.Matrix4();

export function animateFieldBoss(
  boss: NonNullable<ReturnType<typeof createFieldBoss>>,
  nowMs: number,
  deltaMs: number,
  heading: number | undefined,
  reducedMotion = false,
  follows = false,
) {
  boss.animate(nowMs, deltaMs, reducedMotion, follows);
  if (heading !== undefined) {
    const angle = heading - boss.rotation.y;
    const shortest = Math.atan2(Math.sin(angle), Math.cos(angle));
    const elapsed = T.MathUtils.clamp(deltaMs, 0, 100);
    boss.rotation.y += shortest * -Math.expm1(-elapsed / 150);
  }

  // Compose the pose after translation, heading and display scale. Both feet
  // stay planted: the breathing and weight shift are proportional to local Y.
  boss.matrixAutoUpdate = false;
  boss.updateMatrix();
  if (!reducedMotion) {
    const phase = nowMs / 1000 + boss.position.x * 0.31 + boss.position.z * 0.17;
    stance.makeShear(0, 0, 0.027 * Math.sin(1.9 * phase), 0.016 * Math.sin(2.5 * phase), 0, 0);
    stance.elements[5] = 1 + 0.024 * Math.sin(3.88 * phase);
    boss.matrix.multiply(stance);
  }
}
