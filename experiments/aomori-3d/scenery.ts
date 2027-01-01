import { finishBuild } from './finishBuild';
import * as T from 'three';
import { createRng, type Rng } from '../../src/core/rng';
import { ROAD_TILE, STAIRS_TILE, RIDGE_TILE, PREFECTURE_BORDER_TILE } from '../../src/core/world/ground';
import { field } from './field';
import { travelGroup, type RegionId } from './regions';

const rock = new T.DodecahedronGeometry(0.5);
const crag = new T.CylinderGeometry(0.09, 0.5, 1, 6).toNonIndexed();
crag.computeVertexNormals();
const stone = new T.BoxGeometry();
const paint = new T.MeshLambertMaterial();

// Batch repeated plants, fruit, rocks and planks by shape, retaining their individual tints.
export class Scenery {
  private readonly batches = new Map<
    number,
    Map<T.BufferGeometry, { matrix: T.Matrix4; color: T.Color }[]>
  >();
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
    // Split by neighbourhood so the GPU never draws the whole prefecture for one step.
    const sector = Math.floor(matrix.elements[12]! / 10) + 128 * Math.floor(matrix.elements[14]! / 10);
    let batches = this.batches.get(sector);
    if (!batches) this.batches.set(sector, (batches = new Map()));
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push({ matrix, color });
  }

  model(model: T.Object3D) {
    model.updateMatrixWorld(true);
    model.traverse((part) => {
      if (part instanceof T.Mesh) this.place(part.geometry, part.material.color, part.matrixWorld);
    });
  }

  stamp(model: Scenery, transform: T.Matrix4) {
    for (const sector of model.batches.values())
      for (const [shape, parts] of sector)
        for (const { matrix, color } of parts)
          this.place(shape, color, new T.Matrix4().multiplyMatrices(transform, matrix));
  }

  private visitBounds(visit: (bounds: T.Box3) => boolean): boolean {
    const partBounds = new T.Box3();
    for (const sector of this.batches.values()) {
      for (const [shape, parts] of sector) {
        if (!shape.boundingBox) shape.computeBoundingBox();
        for (const { matrix } of parts) {
          partBounds.copy(shape.boundingBox!).applyMatrix4(matrix);
          if (visit(partBounds)) return true;
        }
      }
    }
    return false;
  }

  intersects(bounds: readonly T.Box3[]): boolean {
    return this.visitBounds((part) => bounds.some((obstacle) => obstacle.intersectsBox(part)));
  }

  bounds(): T.Box3 {
    const bounds = new T.Box3();
    this.visitBounds((part) => {
      bounds.union(part);
      return false;
    });
    return bounds;
  }

  finish(material: T.Material = paint) {
    const group = new T.Group();
    for (const sector of this.batches.values())
      for (const [geometry, parts] of sector) {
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
  const shape = new T.SphereGeometry(0.5, 12, 7);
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
  8,
);

// A neutral vertex color lets bark and fruit share the shaded foliage material.
const treePaint = new T.MeshLambertMaterial({ vertexColors: true });
for (const geometry of [branch, leaf, apple, rock, crag, stone]) {
  const colors = new Float32Array(geometry.getAttribute('position').count * 3).fill(1);
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
}

function addApple(
  tree: Scenery,
  x: number,
  y: number,
  z: number,
  size: number,
  rng: Rng,
  golden: boolean,
  regionId: RegionId,
) {
  if (regionId === 'yamagata') {
    // Two stems meet above each pair of smaller cherries.
    for (const side of [-1, 1]) {
      tree.put(
        branch,
        0x684533,
        x + side * size * 0.13,
        y + size * 0.26,
        z,
        0.028,
        size * 0.56,
        0.028,
        side * 0.52,
      );
      tree.put(
        apple,
        side > 0 ? 0xe11d36 : 0xff4431,
        x + side * size * 0.29,
        y,
        z,
        size * 0.6,
        size * 0.61,
        size * 0.58,
      );
    }
    return;
  }
  const tint =
    regionId === 'fukushima' || regionId === 'yamanashi'
      ? rng.pick([0xff847b, 0xffaa82, 0xffb88a])
      : golden
        ? rng.pick([0xffbf15, 0xffda31, 0xffe137])
        : rng.pick([0xe52622, 0xf6381a, 0xff5025]);
  tree.put(apple, tint, x, y, z, size, size, size);
  tree.put(branch, 0x63391d, x + 0.017, y + size * 0.48, z, 0.041, 0.129, 0.041, -0.24);
  tree.put(leaf, 0xb6df3b, x + 0.107, y + size * 0.62, z, 0.22, 0.087, 0.14, 0.43);
  tree.put(leaf, 0xffddad, x - size * 0.29, y + size * 0.25, z + size * 0.36, 0.057, 0.075, 0.051, -0.35);
}

function appleTree(tree: Scenery, rng: Rng, variant: number, regionId: RegionId) {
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
      for (let tip = 0; tip < 2; tip++) {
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
        0.33 + rng.next() * 0.055,
        rng,
        variant === 2,
        regionId,
      );
      if (!tier && rng.chance(0.42)) {
        addApple(
          tree,
          x + Math.cos(angle - 0.49) * offset,
          y - 0.048,
          z + Math.sin(angle - 0.49) * offset,
          0.29,
          rng,
          variant === 2,
          regionId,
        );
      }
    }
  });
}

export function orchardTree(variant: number) {
  return regionalOrchardTree(variant, field.id);
}

function regionalOrchardTree(variant: number, regionId: RegionId) {
  const rng = createRng('aomori:apple:' + variant);
  const tree = new Scenery();
  const lean = variant === 1 ? 0.31 : variant === 3 ? -0.18 : 0.07;
  tree.put(branch, 0x8a4829, -lean * 0.5, 0.81, 0, 0.41, 1.75, 0.41, -lean);
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    tree.put(
      branch,
      0x98502c,
      Math.cos(a) * 0.18 - lean,
      0.16,
      Math.sin(a) * 0.18,
      0.2,
      0.52,
      0.21,
      0.71,
      -a,
    );
  }
  appleTree(tree, rng, variant, regionId);
  return tree;
}

function blossomTree(tree: Scenery, x: number, y: number, z: number) {
  tree.put(branch, 0x723c31, x, y + 0.52, z, 0.22, 1.1, 0.22, 0.12);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    const dx = Math.sin(a) * (i === 5 ? 0 : 0.34),
      dz = Math.cos(a) * (i === 5 ? 0 : 0.34);
    tree.put(branch, 0x894735, x + dx * 0.5, y + 0.79, z + dz * 0.5, 0.12, 0.58, 0.12, -0.7, a - Math.PI / 2);
    tree.put(
      canopy,
      i === 5 ? 0xffcedd : i % 2 ? 0xfc91b2 : 0xffadc8,
      x + dx,
      y + (i === 5 ? 1.42 : 1.1) + i * 0.017,
      z + dz,
      0.79,
      0.65,
      0.78,
      0,
      a,
    );
    tree.put(leaf, 0xfff0ef, x + dx * 1.56, y + 1.35, z + dz * 1.56, 0.16, 0.12, 0.16, 0, a);
  }
}

function bambooGrove(plants: Scenery, x: number, y: number, z: number) {
  for (const stalk of [-1, 0, 1]) {
    const px = x + 0.225 * stalk;
    const pz = z - (stalk ? 0.18 : 0.36);
    const h = 1.53 + Math.sin(3 * x + 7 * z + 4 * stalk) * 0.33;
    plants.put(branch, stalk ? 0x598738 : 0x7a9d35, px, y + h / 2, pz, 0.085, h, 0.085);
    for (let node = 1; node <= 4; node++) {
      const py = y + (h * node) / 5;
      plants.put(branch, 0xb3c559, px, py, pz, 0.099, 0.038, 0.099);
      if (node < 3) continue;
      const side = node === 3 ? -1 : 1;
      plants.put(leaf, 0x33773b, px + side * 0.104, py + 0.076, pz, 0.075, 0.363, 0.138, -side * 0.94);
      plants.put(leaf, 0x83af3b, px - side * 0.071, py + 0.093, pz + 0.068, 0.067, 0.32, 0.155, side * 0.68);
    }
  }
}

// Layered fronds, a slightly leaning trunk and hanging nuts on southern sand tiles.
function shorePalm(plants: Scenery, x: number, y: number, z: number, phase: number) {
  const lean = 0.13 * Math.cos(phase);
  const top = 0.87 + 0.12 * Math.sin(phase);
  plants.put(branch, 0x926339, x + lean / 2, y + top / 2, z, 0.135, top + 0.045, 0.135, -lean);
  for (let j = 0; j < 7; j++) {
    const a = phase + (j * 2 * Math.PI) / 7;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const tint = [0x388c4a, 0x6eb53f, 0x26844a][j % 3]!;
    plants.put(
      leaf,
      tint,
      x + lean + dx * 0.204,
      y + top + 0.067,
      z + dz * 0.204,
      0.52,
      0.105,
      0.208,
      0.27,
      -a,
    );
    plants.put(
      leaf,
      tint,
      x + lean + dx * 0.506,
      y + top + 0.026,
      z + dz * 0.506,
      0.39,
      0.091,
      0.155,
      -0.63,
      -a,
    );
  }
  for (const side of [-1, 1])
    plants.put(rock, 0xdd9b40, x + lean + side * 0.065, y + top - 0.047, z + 0.051, 0.116, 0.152, 0.123);
}

// Check the final rotated geometry, including low branches and the tips of rocks.
// Keep the whole cluster together, preserving its height and as much width as possible.
export function clearRoad(model: Scenery, x: number, z: number, isRoad: (x: number, z: number) => boolean) {
  const box = model.bounds();
  if (box.isEmpty()) return model;
  let left = box.min.x,
    right = box.max.x,
    back = box.min.z,
    front = box.max.z;
  for (let row = Math.floor(box.min.z + 0.5); row < box.max.z + 0.5; row++) {
    for (let col = Math.floor(box.min.x + 0.5); col < box.max.x + 0.5; col++) {
      if (!isRoad(col, row)) continue;
      if (col < x) left = Math.max(left, x - 0.49);
      if (col > x) right = Math.min(right, x + 0.49);
      if (row < z) back = Math.max(back, z - 0.49);
      if (row > z) front = Math.min(front, z + 0.49);
    }
  }
  if (left === box.min.x && right === box.max.x && back === box.min.z && front === box.max.z) return model;
  const sx = (right - left) / (box.max.x - box.min.x),
    sz = (front - back) / (box.max.z - box.min.z);
  const fit = new T.Matrix4().makeScale(sx, 1, sz);
  fit.setPosition(left - sx * box.min.x, 0, back - sz * box.min.z);
  const adjusted = new Scenery();
  adjusted.stamp(model, fit);
  return adjusted;
}

// Keep each complete tree or rock cluster together until the final GPU batching step.
export class PlantBatch {
  private readonly entries: { model: Scenery; matrix: T.Matrix4; box: T.Box3; space: T.Box3 }[] = [];
  stamp(model: Scenery, matrix = unchanged) {
    const box = model.bounds().applyMatrix4(matrix);
    if (!box.isEmpty()) this.entries.push({ model, matrix, box, space: box.clone() });
  }
  emit(target: Scenery) {
    finishBuild(this.emitSteps(target));
  }
  *emitSteps(target: Scenery) {
    // Sweep the original bounds. Only shrink the available space, so a resolved
    // pair stays separate even when a third neighbour is added.
    const sorted = [...this.entries].sort((a, b) => a.box.min.x - b.box.min.x);
    for (const [i, a] of sorted.entries()) {
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j]!;
        if (b.box.min.x > a.box.max.x) break;
        if (a.space.intersectsBox(b.space)) separate(a.space, b.space);
      }
    }
    for (const [i, { model, matrix, box, space }] of this.entries.entries()) {
      if (i % 64 === 0) yield;
      if (box.equals(space)) {
        target.stamp(model, matrix);
        continue;
      }
      const sx = (space.max.x - space.min.x) / (box.max.x - box.min.x);
      const sz = (space.max.z - space.min.z) / (box.max.z - box.min.z);
      const fit = new T.Matrix4().makeScale(sx, 1, sz);
      fit.setPosition(space.min.x - sx * box.min.x, 0, space.min.z - sz * box.min.z);
      target.stamp(model, fit.multiply(matrix));
    }
  }
}

// Split along the axis that preserves the larger fraction of both models.
function separate(a: T.Box3, b: T.Box3) {
  const distance = (axis: 'x' | 'z') =>
    (b.max[axis] + b.min[axis] - a.max[axis] - a.min[axis]) /
    (a.max[axis] - a.min[axis] + b.max[axis] - b.min[axis]);
  const dx = distance('x'),
    dz = distance('z');
  const axis = Math.abs(dx) > Math.abs(dz) ? 'x' : 'z';
  const [left, right] = (axis === 'x' ? dx : dz) < 0 ? [b, a] : [a, b];
  const w = left.max[axis] - left.min[axis],
    d = right.max[axis] - right.min[axis];
  const split = left.min[axis] + ((right.max[axis] - left.min[axis]) * w) / (w + d);
  const gap = Math.min(0.006, w * 0.05, d * 0.05);
  left.max[axis] = Math.min(left.max[axis], split - gap);
  right.min[axis] = Math.max(right.min[axis], split + gap);
}
const unchanged = new T.Matrix4();
export function stampPlant(
  plants: PlantBatch,
  model: Scenery,
  x: number,
  z: number,
  buildings: readonly T.Box3[],
) {
  if (!buildings.length) {
    plants.stamp(model, unchanged);
    return;
  }
  const nearby = buildings.filter(
    ({ min, max }) => min.x < x + 2 && max.x > x - 2 && min.z < z + 2 && max.z > z - 2,
  );
  if (nearby.length && model.intersects(nearby)) fitInCell(plants, model, nearby, x, z);
  else plants.stamp(model, unchanged);
}

// Keep the largest clear rectangle in the blocked tile, even beside two structures.
function fitInCell(plants: PlantBatch, model: Scenery, nearby: readonly T.Box3[], x: number, z: number) {
  const bounds = model.bounds();
  let spaces = [{ left: x - 0.49, right: x + 0.49, back: z - 0.49, front: z + 0.49 }];
  for (const { min, max } of nearby) {
    if (min.y > bounds.max.y || max.y < bounds.min.y) continue;
    spaces = spaces.flatMap((space) => {
      const { left, right, back, front } = space;
      if (min.x > right || max.x < left || min.z > front || max.z < back) return [space];
      return [
        { ...space, right: min.x - 0.01 },
        { ...space, left: max.x + 0.01 },
        { ...space, front: min.z - 0.01 },
        { ...space, back: max.z + 0.01 },
      ].filter((r) => r.right > r.left && r.front > r.back);
    });
    if (!spaces.length) return;
  }
  const area = (r: (typeof spaces)[number]) => (r.right - r.left) * (r.front - r.back);
  const { left, right, back, front } = spaces.reduce((a, b) => (area(a) >= area(b) ? a : b));
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  const sx = Math.min(1, (right - left) / size.x);
  const sz = Math.min(1, (front - back) / size.z);
  const fit = new T.Matrix4().makeScale(sx, 1, sz);
  fit.setPosition((left + right) / 2 - sx * center.x, 0, (back + front) / 2 - sz * center.z);
  plants.stamp(model, fit);
}

export function buildVegetation(...args: Parameters<typeof prepareVegetation>) {
  return finishBuild(prepareVegetation(...args));
}

export function* prepareVegetation(
  occupied: ReadonlySet<number>,
  obstacleBounds: readonly T.Box3[],
  source = field,
  output = new Scenery(),
) {
  const { id: regionId, background, fieldWidth, height, structureTiles, treeAt } = source;
  const plants = new PlantBatch();
  const isRoad = (x: number, z: number) => {
    const tile = source.tileAt(x, z);
    return tile === ROAD_TILE || tile === STAIRS_TILE;
  };
  // Only check road clearance along path edges.
  const roadEdges = new Set<number>();
  background.forEach((tile, i) => {
    if (tile !== ROAD_TILE && tile !== STAIRS_TILE) return;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((i % fieldWidth) + dx >= 0 && (i % fieldWidth) + dx < fieldWidth)
          roadEdges.add(i + dz * fieldWidth + dx);
      }
  });
  // Reserve the standing space even when the map paints orchard terrain under a boss.
  const bossSpaces = source.objects
    .filter((o) => o.type === 'midboss' || o.type === 'regionBoss')
    .map((o) => {
      const x = o.x / source.tileSize,
        z = o.y / source.tileSize,
        y = height(x, z);
      return new T.Box3(new T.Vector3(x - 0.72, y, z - 0.72), new T.Vector3(x + 0.72, y + 2, z + 0.72));
    });
  const stoneWall = ['kinki', 'chugoku', 'shikoku', 'kyushu'].includes(travelGroup(regionId));
  const coastal =
    regionId === 'miyazaki' || regionId.startsWith('okinawa') || regionId.startsWith('kagoshima');
  const volcanic = regionId === 'kumamoto' || regionId.startsWith('kagoshima');
  const cedar = ['nara', 'wakayama', 'kochi', 'tokushima', 'miyazaki', 'kagoshima-enclave'].includes(
    regionId,
  );
  const alpine = ['toyama', 'nagano', 'gifu', 'yamanashi', 'niigata', 'shizuoka'].includes(regionId);
  const apples = [0, 1, 2, 3].map((variant) => regionalOrchardTree(variant, regionId));
  const pen = new T.Object3D();
  const rng = createRng(regionId + ':woodland');
  let tilePlants = new Scenery();
  for (const [i, id] of background.entries()) {
    if (i % 128 === 0) yield;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth),
      y = height(x, z);
    const tree = treeAt(x, z);
    if (id === 3 || id === ROAD_TILE || id === STAIRS_TILE || structureTiles.has(i) || occupied.has(i))
      continue;
    // Nearby crowns and rocks can enter a model from outside its occupied tiles.
    const nearby = obstacleBounds.filter(
      ({ min, max }) => min.x < x + 2 && max.x > x - 2 && min.z < z + 2 && max.z > z - 2,
    );
    const roadside = roadEdges.has(i);
    // As in the original orchard, Haru can stand in a tree tile. Set the trunk
    // against the back of its own cell to leave foot space at the centre.
    if (coastal && id === 148 && (x * 3 + z * 7) % 6 === 0) {
      shorePalm(tilePlants, x, y, z - 0.33, i * 1.32);
    } else if (tree?.kind === 'apple') {
      const n = tree.variant;
      const w = [0.48, 0.465, 0.39, 0.47][n]!;
      pen.scale.set(w, [0.48, 0.42, 0.47, 0.485][n]!, w * 0.73);
      pen.position.set(x, y, z - 0.425);
      pen.rotation.y = (rng.next() - 0.5) * 0.8;
      pen.updateMatrix();
      tilePlants.stamp(apples[n]!, pen.matrix);
    } else if (tree?.kind === 'sakura') {
      blossomTree(tilePlants, x, y, z - 0.32);
    } else if (id === RIDGE_TILE) {
      const h = 0.79 + ((x * 7 + z * 3) % 5) * 0.055;
      tilePlants.put(rock, 0x687053, x, y + 0.06, z, 1.08, 0.46, 1.03, 0, i);
      tilePlants.put(crag, 0x797572, x - 0.07, y + h * 0.46, z - 0.09, 0.91, h, 0.85, -0.14, i);
      tilePlants.put(crag, 0xa39d8f, x + 0.22, y + 0.25, z + 0.09, 0.53, 0.59, 0.61, 0.17, -i);
      tilePlants.put(rock, 0xb4ad99, x - 0.24, y + 0.14, z + 0.24, 0.4, 0.37, 0.33, 0, x);
    } else if (id === PREFECTURE_BORDER_TILE) {
      tilePlants.put(stone, 0x6b6660, x, y + 0.15, z, 0.98, 0.3, 0.98);
      tilePlants.put(stone, 0x92887a, x, y + 0.45, z, 0.94, 0.28, 0.94);
      if (stoneWall) {
        // Split each capstone along the local wall. Keep both halves on the blocked cell.
        const alongX = background[i - 1] === id || background[i + 1] === id;
        for (const s of [-1, 1]) {
          tilePlants.put(
            stone,
            (x + z + s * 2) % 3 ? 0xb7b3a1 : 0x9b9a8b,
            x + (alongX ? s * 0.245 : 0),
            y + 0.667,
            z + (alongX ? 0 : s * 0.245),
            alongX ? 0.468 : 0.985,
            0.147,
            alongX ? 0.985 : 0.468,
          );
        }
        if ((x * 5 + z) % 3 === 0)
          tilePlants.put(rock, 0x73913e, x + 0.155, y + 0.738, z - 0.14, 0.482, 0.089, 0.254, 0, i);
      } else tilePlants.put(stone, 0xb8af98, x, y + 0.65, z, 0.99, 0.14, 0.99);
    } else if (regionId === 'kyoto' && tree?.kind === 'forest' && tree.variant === 1) {
      bambooGrove(tilePlants, x, y, z);
    } else if (tree?.kind === 'forest') {
      const spruce = (regionId === 'hokkaido' || alpine || cedar) && tree.variant === 1;
      const h = rng.next() * 0.28 + (spruce ? (cedar ? 1.11 : 0.94) : 0.62);
      tilePlants.put(branch, 0x713820, x, y + 0.2, z - 0.24, 0.17, 0.48, 0.17);
      const tone = spruce
        ? [0x175947, 0x217b5c, 0x51a477]
        : tree.variant === 0
          ? [0x287447, 0x549f3a, 0x88ba37]
          : [0x14614a, 0x2d904f, 0x63b747];
      for (let k = 0; k < 3; k++) {
        const w = 1 - k * 0.16;
        tilePlants.put(
          tree.variant === 0 ? canopy : firBough,
          tone[k]!,
          x,
          y + (0.49 + k * 0.28) * h,
          z - 0.24,
          w,
          0.75 * h,
          w,
          0,
          rng.next() * Math.PI,
        );
      }
    } else if (alpine && id === 12) {
      // The upland tile is still walkable. Keep the little summit at its north edge.
      const h = 0.46 + 0.23 * (1 + Math.sin(x * 0.76 + z * 0.49));
      tilePlants.put(rock, 0x6f7a6e, x, y + 0.088, z - 0.25, 1.01, 0.49, 0.77, 0.04, i);
      tilePlants.put(crag, 0x717883, x - 0.08, y + h / 2, z - 0.31, 0.88, h, 0.535, -0.115, i);
      tilePlants.put(crag, 0xafac9f, x + 0.229, y + 0.241, z - 0.21, 0.52, 0.541, 0.43, 0.216, -i);
      if (h > 0.725)
        tilePlants.put(crag, 0xf2f8f9, x - 0.046, y + h * 0.866, z - 0.31, 0.405, h * 0.32, 0.251, -0.115, i);
    } else if (id === 12 || id === 151 || id === 152 || id === 162) {
      const h = id === 152 ? 0.85 : 0.61;
      tilePlants.put(rock, volcanic ? 0x4e4648 : 0x746e60, x, y + 0.09, z - 0.21, 0.96, h, 0.83, 0.3, i);
      tilePlants.put(
        rock,
        volcanic ? 0x887263 : id === 162 ? 0xc1aea2 : 0xb2a37a,
        x + 0.17,
        y + 0.23,
        z - 0.3,
        0.6,
        h,
        0.62,
        -0.31,
        i,
      );
    } else continue;
    if (roadside) tilePlants = clearRoad(tilePlants, x, z, isRoad);
    if (id !== RIDGE_TILE && id !== PREFECTURE_BORDER_TILE && tilePlants.intersects(bossSpaces)) {
      tilePlants = new Scenery();
      continue;
    }
    if (!tilePlants.intersects(nearby)) {
      plants.stamp(tilePlants);
    } else if (id === RIDGE_TILE || id === PREFECTURE_BORDER_TILE) {
      fitInCell(plants, tilePlants, nearby, x, z);
    }
    tilePlants = new Scenery();
  }
  yield* plants.emitSteps(output);
  yield;
  return output.finish(treePaint);
}
