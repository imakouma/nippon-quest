import * as T from 'three';
import { RoomArt } from './art';
import { shopkeeper, type Costume } from './keeper';
import type { TownId } from './towns';

interface Spot {
  x: number;
  z: number;
  costume: Costume;
}

interface Part {
  node: T.Group;
  local: T.Matrix4;
  color: T.Color;
}

// Keep one draw per shape across town, even when every resident has their own pose.
export function createKeepers(town: TownId, spots: Spot[]) {
  const root = new T.Group();
  const batches = new Map<T.BufferGeometry, Part[]>();
  const pen = new T.Object3D();
  const actors = spots.map(({ x, z, costume }) => {
    const actor = new T.Group();
    root.add(actor);
    actor.position.set(x, 0, z);
    const nodes: Record<string, T.Group> = { root: actor };
    const pivots: Record<string, T.Vector3> = { root: new T.Vector3() };
    shopkeeper(
      (name, parent, px, py, pz) => {
        const node = new T.Group();
        node.name = name;
        nodes[name] = node;
        nodes[parent]!.add(node);
        const pivot = new T.Vector3(px, py, pz);
        pivots[name] = pivot;
        node.position.copy(pivot).sub(pivots[parent]!);
        return new RoomArt(
          {
            put(shape, tint, x, y, z, w, h, d, roll = 0, yaw = 0, pitch = 0) {
              pen.position.set(x, y, z);
              pen.scale.set(w, h, d);
              pen.rotation.set(pitch, yaw, roll);
              pen.updateMatrix();
              if (!batches.has(shape)) batches.set(shape, []);
              batches.get(shape)!.push({ node, local: pen.matrix.clone(), color: new T.Color(tint) });
            },
          },
          -px,
          -pz,
          -py,
        );
      },
      costume,
      town,
    );

    const limbs = ['left', 'right'].map((side) => ({
      hip: nodes[side + 'Hip']!,
      knee: nodes[side + 'Knee']!,
      ankle: nodes[side + 'Ankle']!,
      shoulder: nodes[side + 'Shoulder']!,
      elbow: nodes[side + 'Elbow']!,
      wrist: nodes[side + 'Wrist']!,
    }));
    const offset = 2.3 * x + 4.9 * z + costume.length;
    let attention = 0,
      greetingTime = 0;
    return (seconds: number, dt: number, playerX: number, playerZ: number, reduced: boolean) => {
      const dx = playerX - x,
        dz = playerZ - z;
      const target = dz > 0 && Math.hypot(dx, dz) < 3.3 ? 1 : 0;
      attention = reduced ? 0 : T.MathUtils.damp(attention, target, 5, dt);
      const breath = reduced ? 0 : Math.sin(seconds * 2.4 + offset);
      greetingTime = attention < 0.01 ? 0 : greetingTime + dt;
      const wave =
        attention *
        (1 - 0.87 * T.MathUtils.smoothstep(greetingTime, 1, 1.8)) *
        (0.84 + 0.16 * Math.sin(seconds * 7 + offset));
      const bend = 0.18 * wave;
      const height = 0.15 + 0.18 * Math.cos(bend);
      const torso = nodes.torso!;
      torso.position.y = height;
      torso.rotation.x = 0.024 * breath + 0.035 * wave;
      const head = nodes.head!;
      head.rotation.x = -0.033 * breath + 0.061 * wave;
      head.rotation.y = reduced
        ? 0
        : T.MathUtils.damp(
            head.rotation.y,
            attention * T.MathUtils.clamp(Math.atan2(dx, dz), -0.4, 0.4),
            9,
            dt,
          );
      nodes.eyes!.scale.y = reduced ? 1 : Math.min(1, 0.08 + Math.abs(((seconds + offset) % 4.6) - 4.3) * 13);
      for (const { hip, knee, ankle, shoulder, elbow, wrist } of limbs) {
        const signal = shoulder.position.x < 0 ? wave : 0;
        hip.position.y = height;
        hip.rotation.x = -bend;
        knee.rotation.x = 2 * bend;
        ankle.rotation.x = -bend;
        shoulder.rotation.set(-0.05 * breath - 0.48 * signal, 0, -0.23 * signal);
        elbow.rotation.x = -0.09 * breath - 0.96 * signal;
        wrist.rotation.z = 0.46 * signal * Math.sin(seconds * 11 + offset);
      }
      actor.updateMatrixWorld();
    };
  });
  const paint = new T.MeshLambertMaterial();
  const meshes = Array.from(batches, ([shape, parts]) => {
    const mesh = new T.InstancedMesh(shape, paint, parts.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parts.forEach(({ color }, i) => mesh.setColorAt(i, color));
    root.add(mesh);
    return { mesh, parts };
  });
  let last = 0,
    still = false;
  const matrix = new T.Matrix4();
  function animate(seconds: number, x: number, z: number, reduced: boolean) {
    const dt = T.MathUtils.clamp(seconds - last, 0, 0.1);
    last = seconds;
    if (reduced && still) return;
    still = reduced;
    for (const pose of actors) pose(seconds, dt, x, z, reduced);
    for (const { mesh, parts } of meshes) {
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]!;
        mesh.setMatrixAt(i, matrix.multiplyMatrices(part.node.matrixWorld, part.local));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  animate(0, 0, 0, true);
  return { root, animate };
}
