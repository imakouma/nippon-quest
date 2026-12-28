import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import { basalt } from './basalt';
import type { DungeonPlan } from './plan';
import { cavernFloor } from './cavernFloor';
import { cavernProps } from './cavernProps';

const ice = {
  core: 0x4467a5,
  foot: 0x667fd1,
  seam: 0x9cdff6,
  cliffs: [0x80c5ea, 0x73a6e1, 0x8ed7eb],
  rims: [0xedffff, 0xc4e3fc, 0xe5f5fc],
};
const lake = {
  core: 0x262542,
  foot: 0x2c4774,
  seam: 0x436e96,
  cliffs: [0x505780, 0x48547c, 0x526688],
  rims: [0x5f7297, 0x536085, 0x4d5d85],
};
const sea = {
  core: 0x173750,
  foot: 0x206479,
  seam: 0x50bcba,
  cliffs: [0x345569, 0x38667a, 0x39617b],
  rims: [0x3f8390, 0x4c7f86, 0x448999],
};

export function cavernStone(plan: DungeonPlan) {
  const { width, height, wall, id } = plan;
  const hue = id === 'yamagata' ? ice : id === 'miyagi' ? sea : lake;
  const rng = createRng(id + ':cliffs');
  const rocks = new Scenery();
  const forms = [basalt(3), basalt(4)];
  const props = cavernProps(rocks);
  // Continue the cliff past the exit, including the cliff behind the camera when it turns.
  for (let z = -3; z < height + 3; z++)
    for (let x = -3; x < width + 3; x++) {
      if (wall(x, z)) {
        const exposed = !wall(x - 1, z) || !wall(x + 1, z) || !wall(x, z - 1) || !wall(x, z + 1);
        const h = exposed ? 1.02 + rng.next() * 0.33 : 1.24 + rng.next() * 0.82;
        const form = rng.pick(forms);
        rocks.put(form, hue.core, x, -0.08, z, 1.05, h, 1.05);
        if (exposed) {
          // The sea leaves a pale waterline, the glacier a thicker layer of blue ice.
          const band = (hue === ice ? 0.36 : 0.17) + 0.09 * Math.sin(x * 0.8 + z);
          rocks.put(form, hue.foot, x, -0.02, z, 1.085, band + 0.05, 1.085);
          rocks.put(form, hue.seam, x, band, z, 1.076, 0.112, 1.076);
          rocks.put(form, rng.pick(hue.cliffs), x, band + 0.069, z, 1.058, h - band, 1.058);
          for (const [dx, dz] of [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ] as const) {
            if (wall(x + dx, z + dz)) continue;
            const u = rng.next() * 0.68 - 0.34;
            const px = x + dx * 0.55 + dz * u,
              pz = z + dz * 0.55 - dx * u;
            for (let k = 0; k < 3; k++) {
              const r = 0.09 + (k === 0 ? 0.22 : 0.11) * rng.next();
              rocks.put(
                props.pebble,
                rng.pick(hue.rims),
                px + dx * k * 0.081,
                r * 0.21,
                pz + dz * k * 0.081,
                r,
                0.71 * r,
                r,
                rng.next(),
                k,
              );
            }
            if (hue === ice && rng.chance(0.46)) {
              for (let i = 0; i < 3; i++) {
                const l = (i === 1 ? 0.52 : 0.29) + 0.22 * rng.next();
                rocks.put(
                  props.spike,
                  i === 1 ? 0xbbf9ff : 0x8ad3fc,
                  px + dz * i * 0.13,
                  h + 0.02 - l / 2,
                  pz - dx * i * 0.13,
                  0.16,
                  l,
                  0.15,
                  Math.PI,
                );
              }
            }
          }
        }
        const cap = exposed || hue === ice ? rng.pick(hue.rims) : rng.pick(hue.cliffs);
        rocks.put(form, cap, x, h - 0.105, z, 1.09, hue === ice ? 0.31 : 0.24, 1.09);
        if (rng.chance(0.44)) {
          const w = 0.25 + 0.59 * rng.next();
          rocks.put(
            props.pebble,
            cap,
            x + 0.16,
            h + 0.15,
            z - 0.08,
            w,
            w * (hue === ice ? 0.46 : 0.71),
            w,
            0.06,
            rng.next(),
          );
        }
      }
      if (x < 0 || x >= width || z < 0 || z >= height) continue;
      const gid = plan.decor[z * width + x];
      if (gid) props.add(gid, x, z);
    }
  const stone = new T.MeshLambertMaterial({ vertexColors: true });
  return { walls: rocks.finish(stone), stone, ...props.finish() };
}

export function buildCavern(scene: T.Scene, plan: DungeonPlan) {
  const { walls, stone, lights, animate } = cavernStone(plan);
  const floor = cavernFloor(plan);
  scene.add(walls, lights, floor);
  return { stone, floor: floor.material, animate };
}
