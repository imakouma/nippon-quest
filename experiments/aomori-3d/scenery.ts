import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRng } from '../../src/core/rng';
import { createCottage } from './cottage';
import { cottage, fences, height, rocks, sign, trees, terrain } from './walk';

const cube = new T.BoxGeometry();
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
const ball = new T.SphereGeometry(0.5, 10, 7);
const twig = new T.CylinderGeometry(0.39, 0.5, 1, 9);
const leaf = new T.SphereGeometry(0.5, 6, 4);
const paint = new T.MeshLambertMaterial();

// Batch repeated plants, fruit, rocks and planks by shape, retaining their individual tints.
export class Scenery {
  private readonly batches = new Map<T.BufferGeometry, { matrix: T.Matrix4; color: T.Color }[]>();
  private readonly pen = new T.Object3D();

  put(
    shape: T.BufferGeometry,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
    pitch = 0,
  ) {
    this.pen.position.set(x, y, z);
    this.pen.scale.set(w, h, d);
    this.pen.rotation.set(pitch, yaw, roll);
    this.pen.updateMatrix();
    this.place(shape, new T.Color(tint), this.pen.matrix.clone());
  }

  private place(shape: T.BufferGeometry, color: T.Color, matrix: T.Matrix4) {
    if (!this.batches.has(shape)) this.batches.set(shape, []);
    this.batches.get(shape)!.push({ matrix, color });
  }

  house() {
    const house = createCottage();
    house.position.set(cottage.x, 0, cottage.z);
    house.updateMatrixWorld(true);
    house.traverse((part) => {
      if (part instanceof T.Mesh) this.place(part.geometry, part.material.color, part.matrixWorld);
    });
  }

  finish(material = paint) {
    const group = new T.Group();
    for (const [geometry, parts] of this.batches) {
      const mesh = new T.InstancedMesh(geometry, material, parts.length);
      parts.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

export function buildVillage(world: Scenery) {
  const rng = createRng('hirosaki:orchard');
  const put = world.put.bind(world);
  world.house();
  const treeGroups: { x: number; z: number; crown: T.Group; material: T.MeshLambertMaterial }[] = [];
  function tree(x: number, z: number, y: number, scale: number, fruit: boolean) {
    put(twig, 0x8b4a26, x, y + 0.72 * scale, z, 0.4 * scale, 1.5 * scale, 0.41 * scale);
    for (const side of [-1, 1]) {
      put(
        twig,
        0x945332,
        x + side * 0.22 * scale,
        y + 1.06 * scale,
        z,
        0.21 * scale,
        0.79 * scale,
        0.21 * scale,
        -side * 0.72,
      );
      put(
        twig,
        0x794327,
        x + side * 0.11 * scale,
        y + 0.19 * scale,
        z + 0.09,
        0.21 * scale,
        0.45 * scale,
        0.22 * scale,
        side * 0.47,
      );
    }
    const top = new Scenery();
    const foliage = fruit
      ? [0x439644, 0x5cac37, 0x7dbd32, 0x92c938]
      : [0x207862, 0x26875a, 0x359b54, 0x5cab43];
    top.put(ball, foliage[0]!, 0, 1.72, 0, 2.18, 1.68, 2.04);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      top.put(
        ball,
        foliage[1]!,
        Math.sin(a) * 0.69,
        1.68 + 0.16 * rng.next(),
        Math.cos(a) * 0.68,
        1.16,
        1.2,
        1.12,
      );
      top.put(
        ball,
        foliage[2]!,
        Math.sin(a + 0.4) * 0.43,
        2.18 + 0.11 * rng.next(),
        Math.cos(a + 0.4) * 0.43,
        1.18,
        1.19,
        1.14,
      );
    }
    top.put(ball, foliage[3]!, 0, 2.57, 0, 1.29, 0.91, 1.25);
    for (let i = 0; i < 32; i++) {
      const a = rng.next() * 6.28;
      const b = rng.next() * 1.42 + 0.19;
      const radius = 1.18 * Math.sin(b);
      top.put(
        leaf,
        rng.pick([0xa3d743, 0xd0e852, 0x70bb42]),
        Math.sin(a) * radius,
        1.73 + 1.29 * Math.cos(b),
        Math.cos(a) * radius,
        0.12,
        0.22,
        0.08,
        0.45,
        a,
        b,
      );
    }
    if (fruit)
      for (let i = 0; i < 9; i++) {
        const a = (i + 0.1) * 2.4;
        const b = 0.66 + (i % 3) * 0.42;
        const dx = Math.sin(a) * 1.25 * Math.sin(b),
          dz = Math.cos(a) * 1.25 * Math.sin(b);
        const dy = 1.69 + 1.32 * Math.cos(b);
        top.put(ball, 0xf03822, dx, dy, dz, 0.32, 0.31, 0.32);
        top.put(twig, 0x653019, dx, dy + 0.16, dz, 0.036, 0.12, 0.036, -0.28);
        top.put(leaf, 0xb1df34, dx + 0.09, dy + 0.185, dz, 0.2, 0.073, 0.105, 0.48);
        top.put(leaf, 0xffc395, dx - 0.072, dy + 0.077, dz + 0.107, 0.048, 0.063, 0.041);
      }
    const material = paint.clone();
    const crown = top.finish(material);
    crown.scale.setScalar(scale);
    crown.position.set(x, y, z);
    treeGroups.push({ x, z, crown, material });
  }
  for (const [x, z] of trees) {
    if (terrain(x, z) !== 'water') tree(x, z, height(x, z), 0.85 + rng.next() * 0.23, (x + z) % 3 !== 0);
  }
  // The orchard carries on beyond the playable clearing.
  for (let i = -15; i <= 16; i += 2) {
    if (Math.abs(i - 4) > 1) tree(i, -11, 1.84, 1.1 + rng.next() * 0.38, false);
  }
  for (const [x, z] of rocks) {
    const y = height(x, z);
    put(ball, 0x9c9e81, x, y + 0.18, z, 0.91, 0.78, 0.78, 0.32, 0.3);
    put(ball, 0x818572, x + 0.32, y + 0.08, z + 0.22, 0.44, 0.37, 0.42);
    put(ball, 0xa2c54a, x - 0.08, y + 0.46, z, 0.6, 0.21, 0.55, 0.22);
  }
  for (const [x, z] of fences) {
    const y = height(x, z);
    for (const side of [-1, 1]) {
      put(bevel, 0xae6637, x + side * 0.47, y + 0.4, z, 0.15, 0.81, 0.16);
      put(bevel, 0xffcf85, x + side * 0.47, y + 0.82, z, 0.16, 0.06, 0.17);
      put(bevel, 0xe6994c, x, y + 0.46 + side * 0.16, z, 1.06, 0.14, 0.109);
    }
  }
  put(bevel, 0x8c5128, sign.x, 0.48, sign.z, 0.14, 0.96, 0.14);
  put(bevel, 0x93481d, sign.x, 0.85, sign.z, 0.94, 0.5, 0.14);
  put(bevel, 0xe3974a, sign.x, 0.87, sign.z + 0.05, 0.9, 0.43, 0.12);
  put(cube, 0xffefb9, sign.x, 0.87, sign.z + 0.12, 0.49, 0.068, 0.02);
  for (const side of [-1, 1])
    put(cube, 0xffefb9, sign.x + 0.17, 0.87 + side * 0.062, sign.z + 0.12, 0.22, 0.064, 0.025, -side * 0.68);

  // Slightly cambered footbridge, one tile wide at the railings.
  for (let i = 0; i <= 12; i++) {
    const x = 2.29 + i * 0.285;
    const y = 0.25 - 0.082 * (x - 4) ** 2;
    const tilt = -0.164 * (x - 4);
    put(bevel, rng.pick([0xd48a47, 0xeaac62, 0xf2b86f]), x, y - 0.058, 0, 0.285, 0.135, 1.55, tilt);
    for (const side of [-1, 1]) {
      const z = side * 0.713;
      if (i % 3 === 0) {
        put(bevel, 0xa32d1c, x, y + 0.135, z, 0.17, 0.99, 0.17);
        put(bevel, 0x4b3730, x, y + 0.653, z, 0.186, 0.108, 0.186);
        put(ball, 0xffbc4c, x, y + 0.735, z, 0.144, 0.126, 0.144);
      }
      put(cube, 0xec4925, x, y + 0.51, z, 0.303, 0.104, 0.142, tilt);
      put(cube, 0xc73318, x, y + 0.21, z, 0.303, 0.063, 0.09, tilt);
      put(cube, 0x7f331e, x, y - 0.18, z, 0.31, 0.16, 0.14, tilt);
    }
  }
  for (let i = 0; i < 12; i++) {
    const top = ((i + 1) * 1.84) / 12,
      z = -3.5 - (i + 0.5) / 4;
    put(bevel, i % 2 ? 0xb9a083 : 0xd1b895, -1, top / 2, z, 1.03, top, 0.291);
    put(bevel, 0xf3d5a5, -1, top, z, 1.055, 0.063, 0.29);
  }
  return treeGroups;
}
