import * as T from 'three';
import { battleModel } from '../orchardBattle/battleModel';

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
  const boss = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  boss.castShadow = boss.receiveShadow = true;
  return boss;
}

const stance = new T.Matrix4();

export function animateFieldBoss(
  boss: T.Mesh,
  nowMs: number,
  deltaMs: number,
  heading: number | undefined,
  reducedMotion = false,
) {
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
