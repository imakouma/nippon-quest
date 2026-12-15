import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRng, type Rng } from '../../src/core/rng';
import { createCottage } from './cottage';
import { cottage, fences, height, rocks, sign, trees, terrain } from './walk';

const cube = new T.BoxGeometry();
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
const ball = new T.SphereGeometry(0.5, 10, 7);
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

// Widen and scallop the lower silhouette, then shade each clump from within.
function foliage(conifer: boolean) {
  const shape = new T.SphereGeometry(0.5, 16, 9);
  const points = shape.getAttribute('position');
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const angle = Math.atan2(z, x);
    const wave = Math.sin(5 * angle + 3 * y) * Math.cos(y * Math.PI);
    const radius = (1 + 0.11 * wave) * (conifer ? 0.75 - 1.35 * y : 1 - 0.21 * y);
    points.setXYZ(i, x * radius, y + wave * 0.035, z * radius);
    const sun = y + 0.5;
    colors.push(0.28 + 0.72 * sun, 0.42 + 0.58 * sun, 0.59 + 0.41 * sun);
  }
  shape.computeVertexNormals();
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return shape;
}

const canopy = foliage(false);
const firBough = foliage(true);
const branch = new T.CylinderGeometry(0.25, 0.5, 1, 8);
const leaf = new T.OctahedronGeometry(0.5, 0);
const apple = new T.LatheGeometry(
  [
    [0, -0.39],
    [0.22, -0.45],
    [0.39, -0.32],
    [0.5, 0.06],
    [0.46, 0.29],
    [0.29, 0.44],
    [0.15, 0.42],
    [0, 0.32],
  ].map(([radius, y]) => new T.Vector2(radius, y)),
  12,
);

// A neutral vertex color lets bark and fruit share the shaded foliage material.
const treePaint = new T.MeshLambertMaterial({ vertexColors: true });
for (const geometry of [branch, leaf, apple]) {
  const colors = new Float32Array(geometry.getAttribute('position').count * 3).fill(1);
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
}

function addApple(tree: Scenery, x: number, y: number, z: number, size: number, rng: Rng) {
  tree.put(apple, rng.pick([0xe52622, 0xf6381a, 0xff5025]), x, y, z, size, size, size);
  tree.put(branch, 0x63391d, x + 0.017, y + size * 0.48, z, 0.041, 0.129, 0.041, -0.24);
  tree.put(leaf, 0xb6df3b, x + 0.107, y + size * 0.62, z, 0.22, 0.087, 0.14, 0.43);
  tree.put(leaf, 0xffddad, x - size * 0.29, y + size * 0.25, z + size * 0.36, 0.057, 0.075, 0.051, -0.35);
}

function appleTree(tree: Scenery, rng: Rng) {
  const leaves = rng.pick([
    [0x348142, 0x5cb137, 0x8bc832, 0xd3e75b],
    [0x257655, 0x369e4c, 0x73be38, 0xbce753],
    [0x45882e, 0x7bb636, 0x9dd436, 0xe4ef70],
  ] as const);
  tree.put(canopy, leaves[0], 0, 1.74, 0, 1.85, 1.38, 1.79);
  const turn = rng.next() * Math.PI * 2;
  const tiers = [5, 3, 1];
  tiers.forEach((count, tier) => {
    for (let i = 0; i < count; i++) {
      const angle = turn + (Math.PI * 2 * i) / count + tier * 0.81 + rng.next() * 0.34;
      const reach = 0.63 - tier * 0.28 + rng.next() * 0.115;
      const x = Math.cos(angle) * reach,
        z = Math.sin(angle) * reach;
      const y = 1.52 + tier * 0.47 + rng.next() * 0.28;
      const width = 0.95 + rng.next() * 0.33;
      if (!tier) tree.put(branch, 0x955031, x * 0.48, 1.03, z * 0.48, 0.24, 1.05, 0.24, -0.79, -angle);
      tree.put(canopy, leaves[tier + 1]!, x, y, z, width, width * 0.9, width, 0, angle);
      // Paired leaf tips hug the sunlit arc of their own lobe.
      for (let tip = 0; tip < 3; tip++) {
        const a = angle + tip * 1.78;
        const dx = x + Math.cos(a) * width * 0.34,
          dz = z + Math.sin(a) * width * 0.34;
        for (const side of [-1, 1]) {
          const lean = a + side * 0.68;
          tree.put(
            leaf,
            leaves[3],
            dx + Math.cos(lean) * 0.068,
            y + width * 0.33,
            dz + Math.sin(lean) * 0.068,
            0.24,
            0.084,
            0.14,
            0.36,
            -lean,
          );
        }
      }
      if (tier === 2) continue;
      const fruitAngle = angle + 0.22;
      const offset = width * 0.49;
      addApple(
        tree,
        x + Math.cos(fruitAngle) * offset,
        y + width * 0.14,
        z + Math.sin(fruitAngle) * offset,
        0.32 + rng.next() * 0.065,
        rng,
      );
      if (!tier && rng.chance(0.42)) {
        addApple(
          tree,
          x + Math.cos(angle - 0.49) * offset,
          y - 0.048,
          z + Math.sin(angle - 0.49) * offset,
          0.28,
          rng,
        );
      }
    }
  });
}

function orchardTree(x: number, z: number, fir: boolean, scale: number) {
  const rng = createRng('orchard-tree:' + x + ',' + z);
  const tree = new Scenery();
  const bark = rng.pick([0x955331, 0x87482a, 0x9a6035]);
  tree.put(branch, bark, 0, 0.81, 0, 0.47, 1.71, 0.47, 0.07);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    tree.put(branch, bark, Math.cos(a) * 0.18, 0.15, Math.sin(a) * 0.18, 0.23, 0.51, 0.23, 0.69, -a);
    tree.put(leaf, 0x76b72e, Math.cos(a) * 0.31, 0.084, Math.sin(a) * 0.31, 0.12, 0.31, 0.115, -0.69, -a);
  }
  if (fir) {
    const tiers = [0x156446, 0x1b8564, 0x35a16d, 0x71c154];
    tiers.forEach((tint, index) => {
      const width = 2.22 - index * 0.38;
      tree.put(firBough, tint, 0, 1.34 + index * 0.48, 0, width, 1.45, width, 0, index * 0.52);
    });
  } else appleTree(tree, rng);
  const crown = tree.finish(treePaint);
  crown.scale.setScalar(scale);
  crown.position.set(x, height(x, z), z);
  return crown;
}

export function buildVillage(world: Scenery) {
  const rng = createRng('hirosaki:orchard');
  const put = world.put.bind(world);
  const treeGroups = [];
  for (const [x, z] of trees) {
    if (terrain(x, z) === 'water') continue;
    const fir = (x + z) % 3 === 0 && x !== 1;
    treeGroups.push(orchardTree(x, z, fir, 0.83 + rng.next() * 0.22));
  }
  // Tapering evergreens behind the orchard frame the waterfall.
  for (let x = -15; x <= 16; x += 2) {
    if (Math.abs(x - 4) > 1) treeGroups.push(orchardTree(x, -11, true, 0.91 + rng.next() * 0.42));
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
