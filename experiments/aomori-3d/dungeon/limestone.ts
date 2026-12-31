import { clearChests } from './chestClearance';
import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import { basalt } from './basalt';
import { cavernProps } from './cavernProps';
import { limestoneFloor } from './limestoneFloor';
import { limestoneStyle } from './limestoneStyle';
import type { DungeonPlan } from './plan';

// Broader at the root, fluted along the length where the water runs.
function calcite() {
  const shape = new T.LatheGeometry(
    [
      new T.Vector2(0, 0),
      new T.Vector2(0.5, 0),
      new T.Vector2(0.39, 0.15),
      new T.Vector2(0.29, 0.28),
      new T.Vector2(0.24, 0.53),
      new T.Vector2(0.11, 0.84),
      new T.Vector2(0, 1),
    ],
    10,
  );
  const points = shape.getAttribute('position');
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const fold = Math.floor(i / 7) % 2 ? 0.78 : 1;
    points.setXYZ(i, points.getX(i) * fold, points.getY(i), points.getZ(i) * fold);
    const v = (0.62 + 0.64 * points.getY(i)) * fold;
    colors.push(v, v, v);
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

export function limestoneStone(plan: DungeonPlan) {
  const { id, wall, width, height, decor } = plan;
  const palette = limestoneStyle(id);
  const drapes = palette.formation === 'drapes';
  const shelves = palette.formation === 'shelves' || palette.formation === 'terraces';
  const needles = palette.formation === 'needles';
  const landmarks = [...plan.chests, plan.boss];
  const lowerRims = id !== 'gunma' && id !== 'saitama' && id !== 'tokyo';
  const rocks = new Scenery();
  const props = cavernProps(rocks);
  const rng = createRng(id + ':limestone');
  const form = basalt(6);
  const spike = calcite();
  const sides = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ] as const;
  for (let z = -3; z < height + 3; z++)
    for (let x = -3; x < width + 3; x++) {
      const gid = x >= 0 && z >= 0 && x < width && z < height ? decor[z * width + x] : 0;
      if (gid === 253) {
        // The map shows both a stalactite and a stalagmite on the same blocked tile.
        rocks.put(props.pebble, palette.bed, x, 0.1, z, 1, 0.44, 0.95);
        rocks.put(spike, palette.rim, x, 0.12, z - 0.12, 0.81, 1.45, 0.7);
        rocks.put(spike, 0xfffbea, x, 1.48, z - 0.1, 0.64, 0.95, 0.57, Math.PI);
        for (const side of [-1, 1]) {
          const tone = rng.pick(palette.tints);
          rocks.put(spike, tone, x + side * 0.26, 0.13, z + 0.12, 0.4, 0.59 + side * 0.19, 0.37);
          rocks.put(spike, tone, x + side * 0.14, 1.46, z + 0.03, 0.26, 0.51 - side * 0.18, 0.22, Math.PI);
        }
      } else if (gid) props.add(gid, x, z);
      if (!wall(x, z)) continue;
      const faces = sides.filter(([dx, dz]) => !wall(x + dx, z + dz));
      const close = lowerRims && landmarks.some((p) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) <= 1);
      const h = close ? 0.41 : faces.length ? 0.95 + 0.26 * rng.next() : 1.19 + 0.68 * rng.next();
      rocks.put(form, palette.base, x, -0.09, z, 1.067, h + 0.1, 1.067);
      if (!faces.length) {
        const size = 0.4 + 0.72 * rng.next();
        rocks.put(props.pebble, palette.bed, x, h - 0.1, z, size, 0.61 * size, size, 0, rng.next());
        continue;
      }
      rocks.put(form, palette.bed, x, 0.2, z, 1.079, h - 0.17, 1.079);
      rocks.put(form, palette.rim, x, h - 0.12, z, 1.105, 0.28, 1.105);
      for (const [dx, dz] of faces) {
        const u = x + dx * 0.535,
          v = z + dz * 0.535;
        // Fujidō's draped flowstone, Hashidate's rimstone shelves, Nippara's lit spires.
        const count = drapes ? 5 : needles ? 6 : 3;
        for (let j = 0; j < count; j++) {
          const d = (j + 0.5) / count - 0.5;
          if (gid === 54 && dz === 1 && Math.abs(d) < 0.23) continue;
          const length = Math.min(h, (drapes ? 0.4 : 0.22) + rng.next() * (needles ? 0.69 : 0.44));
          rocks.put(
            spike,
            rng.pick(palette.tints),
            u + dz * d,
            h + 0.07,
            v - dx * d,
            drapes ? 0.31 : needles ? 0.134 : 0.25,
            length,
            0.28,
            Math.PI,
          );
        }
        if (palette.formation === 'terraces') {
          // Pale, nested lips of calcite follow the inner face, like Akiyoshido's rimstone pools.
          for (let i = 0; i < 3; i++) {
            const w = 0.82 - i * 0.16;
            const px = u - 0.17 * dx,
              pz = v - 0.17 * dz;
            rocks.put(form, palette.rim, px, i * 0.11, pz, w, 0.09, w);
            rocks.put(form, palette.bed, px, i * 0.11 + 0.064, pz, w - 0.07, 0.045, w - 0.07);
          }
        } else if (shelves) {
          for (let i = 0; i < 3; i++) {
            const w = 0.73 - 0.14 * i;
            rocks.put(
              props.pebble,
              i === 1 ? palette.bed : palette.rim,
              u - 0.12 * dx,
              0.066 + 0.105 * i,
              v - 0.12 * dz,
              w,
              0.18,
              w,
              0,
              rng.next(),
            );
          }
        }
      }
      if (!close && !shelves && rng.chance(drapes ? 0.32 : 0.65)) {
        const [dx, dz] = faces[0]!;
        for (const d of [-0.18, 0, 0.17]) {
          const length = 0.25 + rng.next() * (drapes ? 0.35 : 0.58);
          rocks.put(
            spike,
            rng.pick(palette.tints),
            x + dz * d,
            h,
            z - dx * d,
            0.26,
            length,
            0.26,
            -d * dz,
            0,
            -d * dx,
          );
        }
      }
    }
  const stone = new T.MeshLambertMaterial({ vertexColors: true });
  const { lights, torches, animate: flicker } = props.finish();
  // A single animated draw for every shallow puddle, never for a dry tile.
  const wet = plan.background.flatMap((gid, i) => (gid === 222 ? [i] : []));
  const ripples = new T.InstancedMesh(
    new T.RingGeometry(0.44, 0.5, 20, 1, 0.42, 3.71).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xd3ffff, transparent: true, opacity: 0.65, depthWrite: false }),
    wet.length,
  );
  ripples.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const transform = new T.Matrix4();
  function animate(t: number) {
    flicker(t);
    wet.forEach((tile, i) => {
      const r = 0.41 + 0.15 * Math.sin(2.45 * t + tile);
      transform.makeScale(r, 1, r * 0.64).setPosition(tile % width, 0.009, Math.floor(tile / width));
      ripples.setMatrixAt(i, transform);
    });
    ripples.instanceMatrix.needsUpdate = true;
  }
  return { walls: clearChests(rocks.finish(stone), plan), lights, torches, ripples, stone, animate };
}

export function buildLimestone(scene: T.Scene, plan: DungeonPlan) {
  const { walls, stone, lights, ripples, animate } = limestoneStone(plan);
  const floor = limestoneFloor(plan);
  scene.add(walls, lights, ripples, floor);
  return { floor: floor.material, stone, animate };
}
