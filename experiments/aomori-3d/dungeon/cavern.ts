import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import { basalt } from './basalt';
import type { DungeonPlan } from './plan';
import { cavernFloor } from './cavernFloor';
import { cavernProps } from './cavernProps';
import { cavernStyle } from './cavernStyle';

export function cavernStone(plan: DungeonPlan) {
  const { width, height, wall, id } = plan;
  const hue = cavernStyle(id);
  const frozen = hue.kind === 'ice';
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
          const band = (frozen ? 0.36 : 0.17) + 0.09 * Math.sin(x * 0.8 + z);
          if (id === 'yamanashi') {
            for (const side of [-1, 1]) {
              const height = h + 0.09 * side;
              rocks.put(
                props.shaft,
                side === 1 ? 0x51abdc : 0x99e9ff,
                x + side * 0.25,
                height / 2,
                z + 0.39,
                0.37,
                height,
                0.39,
              );
            }
          }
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
            // Only the seaward faces receive joints, strata or chisel marks.
            if (id === 'fukui' || id === 'saga') {
              // Tojinbo's upright columns and Nanatsugama's tilted basalt.
              const tilt = id === 'saga' ? 0.29 : 0;
              for (const side of [-1, 0, 1]) {
                const w = side * 0.303;
                const top = h + rng.next() * 0.21;
                const color = rng.pick(hue.cliffs);
                rocks.put(
                  props.shaft,
                  color,
                  x + dx * 0.467 + dz * w,
                  top / 2,
                  z + dz * 0.467 - dx * w,
                  0.374,
                  top,
                  0.377,
                  tilt * dz,
                  0,
                  tilt * dx,
                );
                const lip = w - (Math.sin(tilt) * top) / 2;
                rocks.put(
                  props.shaft,
                  rng.pick(hue.rims),
                  x + dx * 0.467 + dz * lip,
                  top * Math.cos(tilt / 2) ** 2,
                  z + dz * 0.467 - dx * lip,
                  0.377,
                  0.063,
                  0.382,
                  tilt * dz,
                  0,
                  tilt * dx,
                );
              }
            }
            if (id === 'oita' && dz === 1) {
              // Hand-cut niches recessed in the south face of Ao-no-Domon.
              rocks.put(props.block, hue.core, x, 0.656, z + 0.534, 0.495, 0.421, 0.055);
              rocks.put(props.block, 0xbca981, x, 0.416, z + 0.57, 0.58, 0.076, 0.177);
              for (const side of [-1, 1])
                rocks.put(props.block, 0x948b78, x + 0.24 * side, 0.663, z + 0.565, 0.078, 0.428, 0.099);
            }
            if (frozen && rng.chance(id === 'yamanashi' ? 0.74 : 0.46)) {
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
        if (exposed && id === 'shizuoka') {
          // Pale, wind-cut sediment beds on the walls of Ryugu Cave.
          for (const y of [0.43, 0.78])
            rocks.put(
              form,
              y < 0.5 ? 0xf5c78f : 0x794446,
              x,
              y + 0.062 * Math.sin(x + z),
              z,
              1.104,
              0.076,
              1.104,
            );
        }
        if (exposed && id === 'tottori') {
          for (const side of [-1, 1]) {
            rocks.put(
              props.pebble,
              rng.pick(hue.rims),
              x + side * 0.216,
              h + 0.105,
              z,
              0.6,
              0.32 + rng.next() * 0.28,
              0.766,
              0.17 * side,
              rng.next(),
            );
          }
        }
        const cap = exposed || frozen ? rng.pick(hue.rims) : rng.pick(hue.cliffs);
        rocks.put(form, cap, x, h - 0.105, z, 1.09, frozen ? 0.31 : 0.24, 1.09);
        if (rng.chance(0.44)) {
          const w = 0.25 + 0.59 * rng.next();
          rocks.put(
            props.pebble,
            cap,
            x + 0.16,
            h + 0.15,
            z - 0.08,
            w,
            w * (frozen ? 0.46 : 0.71),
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
