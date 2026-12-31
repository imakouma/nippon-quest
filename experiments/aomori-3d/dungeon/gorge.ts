import { clearChests } from './chestClearance';
import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import { basalt } from './basalt';
import { cavernProps } from './cavernProps';
import { gorgeFloor, shallow } from './gorgeFloor';
import { gorgeStyle } from './gorgeStyle';
import type { DungeonPlan } from './plan';

// Trace the long, two-tile approach. The bridge cables sit on its banks, never across the trail.
function suspensionRails(plan: DungeonPlan, rocks: Scenery) {
  const { width, height, wall } = plan;
  const bar = new T.BoxGeometry();
  bar.setAttribute(
    'color',
    new T.BufferAttribute(new Float32Array(bar.attributes.position!.count * 3).fill(1), 3),
  );
  for (let x = 1; x < width - 2; x++) {
    const narrow = (z: number) => wall(x - 1, z) && !wall(x, z) && !wall(x + 1, z) && wall(x + 2, z);
    for (let z = 0; z < height; z++) {
      const start = z;
      while (narrow(z)) z++;
      const length = z - start - 1;
      if (length < 6) continue;
      for (const dx of [-1, 1]) {
        const px = x + 0.5 + 1.01 * dx;
        const cable = (n: number) => 1.03 + 0.72 * ((2 * n) / length - 1) ** 2;
        for (let j = 0; j <= length; j++) {
          const end = j === 0 || j === length;
          const h = cable(j),
            pz = start + j;
          rocks.put(bar, end ? 0x2189b2 : 0x8ad2d8, px, h / 2, pz, end ? 0.19 : 0.048, h, end ? 0.22 : 0.048);
          if (end) rocks.put(bar, 0xf2c168, px, h, pz, 0.21, 0.087, 0.25);
          if (j === length) continue;
          const slope = cable(j + 1) - h;
          rocks.put(
            bar,
            0x7ad7e4,
            px,
            h + slope / 2,
            pz + 0.5,
            0.061,
            0.061,
            Math.hypot(1, slope) + 0.04,
            0,
            0,
            -Math.atan(slope),
          );
          rocks.put(bar, 0x246a95, px, 0.91, pz + 0.5, 0.093, 0.084, 1.01);
        }
      }
    }
  }
}

export function gorgeStone(plan: DungeonPlan) {
  const { width, height, wall, background, decor } = plan;
  const rng = createRng(plan.id + ':gorge');
  const style = gorgeStyle(plan.id);
  const landmarks = plan.id === 'ibaraki' ? [plan.boss] : [...plan.chests, plan.boss];
  const rocks = new Scenery();
  const props = cavernProps(rocks);
  const { pebble } = props;
  const shapes = [basalt(6), basalt(7)];
  const moss = [0x66a743, 0x539e43, 0x6caa4a, 0x8ac34e];
  const water = background.flatMap((tile, i) => (tile === shallow ? [i] : []));
  // One batch of shallow glints and another for the falling threads of water.
  const ripples = new T.InstancedMesh(
    new T.RingGeometry(0.4, 0.5, 14, 1, Math.PI * 0.15, Math.PI * 0.76).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xe4fffa, transparent: true, opacity: 0.76, depthWrite: false }),
    water.length,
  );
  const matrix = new T.Matrix4();
  water.forEach((i, k) => {
    matrix.makeScale(0.18 + rng.next() * 0.31, 1, 0.12 + rng.next() * 0.19);
    matrix.setPosition(
      (i % width) + rng.next() * 0.18 - 0.09,
      0.014,
      Math.floor(i / width) + rng.next() * 0.25 - 0.086,
    );
    ripples.setMatrixAt(k, matrix);
  });
  const falls = new Scenery();
  for (let z = -3; z < height + 3; z++) {
    for (let x = -3; x < width + 3; x++) {
      const i = z * width + x;
      if (!wall(x, z)) {
        if (decor[i] === 259) {
          rocks.put(pebble, 0x535f6c, x, 0.28, z, 1.03, 0.8, 0.93, 0.16, rng.next());
          rocks.put(pebble, 0x5a9d42, x - 0.045, 0.57, z, 0.91, 0.29, 0.78, 0.13);
          rocks.put(pebble, 0x99cc51, x + 0.08, 0.67, z, 0.54, 0.2, 0.47, 0.16);
          rocks.put(pebble, 0x788177, x + 0.29, 0.14, z + 0.29, 0.48, 0.33, 0.4);
        } else if (decor[i] === 260) {
          // Paired leaflets follow a curved stem from the centre of each fern.
          rocks.put(pebble, 0x315848, x, 0.13, z, 0.71, 0.34, 0.75);
          for (let k = 0; k < 7; k++) {
            const a = (k * Math.PI * 2) / 7,
              dx = Math.cos(a),
              dz = Math.sin(a);
            const height = 0.44 + rng.next() * 0.24;
            for (let j = 1; j <= 5; j++) {
              const u = j / 5,
                y = 0.12 + height * Math.sin(u * 2.03);
              const w = 0.13 - 0.015 * j;
              for (const s of [-1, 1])
                rocks.put(
                  pebble,
                  moss[j - 2] ?? (j === 1 ? 0x247c43 : 0xbad959),
                  x + dx * u * 0.4 + dz * w * s * 0.48,
                  y,
                  z + dz * u * 0.4 - dx * w * s * 0.48,
                  0.2,
                  0.068,
                  w,
                  0.9 - u,
                  -a + s * 0.59,
                );
            }
          }
        } else if (decor[i]) props.add(decor[i]!, x, z);
        continue;
      }
      const edge = !wall(x - 1, z) || !wall(x + 1, z) || !wall(x, z - 1) || !wall(x, z + 1);
      const form = rng.pick(shapes);
      const ledge = edge
        ? 0.84 + 0.21 * rng.next()
        : 1.23 + 0.58 * rng.next() + 0.2 * Math.sin(x * 0.64 + z * 0.23);
      // The guardian stands in a one-tile recess. Keep its silhouette clear from all four sides.
      let distance = Infinity;
      for (const p of landmarks)
        distance = Math.min(distance, Math.max(Math.abs(x - p.x), Math.abs(z - p.z)));
      const lip = plan.id === 'ibaraki' ? 0.48 : 0.36;
      const h = Math.min(ledge, lip + Math.max(0, distance - 1) * 0.61);
      rocks.put(form, style.base, x, -0.07, z, 1.075, h + 0.08, 1.075);
      if (edge) {
        const seam = Math.min(h - 0.12, 0.24 + 0.089 * Math.sin(0.68 * x + 0.43 * z));
        rocks.put(form, 0x6b8780, x, seam, z, 1.122, 0.125, 1.122);
        rocks.put(form, rng.pick([0x536876, 0x5b6c6e, 0x5d767b]), x, seam + 0.094, z, 1.098, h - seam, 1.098);
      }
      rocks.put(form, rng.pick(edge ? style.bank : style.deep), x, h - 0.061, z, 1.12, 0.23, 1.12);
      // Columnar joints at Kiyotsu and Takachiho, water-cut benches along stepped gorges.
      if (edge && style.relief === 'columns') {
        for (const dx of [-0.25, 0.25])
          for (const dz of [-0.25, 0.25]) {
            const offset = 0.06 + 0.19 * rng.next();
            rocks.put(form, rng.pick(style.bank), x + dx, h + 0.06, z + dz, 0.52, offset, 0.52);
          }
      } else if (edge && style.relief === 'steps') {
        rocks.put(form, rng.pick(style.bank), x, h + 0.09, z, 0.85, 0.16, 0.85);
        rocks.put(form, 0x889692, x, h * 0.51, z, 1.14, 0.082, 1.14);
      } else if (edge && style.relief === 'maple') {
        for (const dx of [-0.22, 0.12, 0.29]) {
          rocks.put(
            pebble,
            rng.pick(style.bank),
            x + dx,
            h + 0.13,
            z + Math.sin(x + dx * 5) * 0.25,
            0.51,
            0.33,
            0.46,
          );
        }
      }
      if (edge && background[i] === 236 && background[i + width] === shallow) {
        // The original face tile feeds the matching shallow directly below it.
        for (let j = -1; j <= 1; j++) {
          const px = x + j * 0.174;
          rocks.put(
            form,
            plan.id === 'ibaraki' ? (j ? 0x3bb0ba : 0x89e4dc) : j ? style.current : style.spray,
            px,
            0.025,
            z + 0.53,
            0.22,
            h + 0.17,
            0.19,
          );
          for (let n = 0; n < 3; n++)
            falls.put(
              pebble,
              0xe2ffff,
              px + 0.04 * j,
              0.22 + 0.29 * n + 0.04 * j,
              z + 0.629,
              0.031,
              0.17,
              0.022,
            );
          rocks.put(pebble, 0xbefff0, px, 0.065, z + 0.64, 0.34, 0.18 + rng.next() * 0.096, 0.31);
        }
      } else if (edge && !wall(x, z + 1)) {
        for (let j = 0; j < 2; j++) {
          const length = 0.13 + 0.42 * rng.next();
          rocks.put(
            pebble,
            rng.pick(moss),
            x + 0.42 * j - 0.23,
            h + 0.059 - length / 2,
            z + 0.525,
            0.16,
            length,
            0.15,
            -0.17,
          );
        }
      }
      if (rng.chance(0.37)) {
        const r = edge ? 0.22 : 0.46;
        rocks.put(
          pebble,
          style.relief === 'moss' ? (edge ? 0x9dcb52 : 0x57904a) : rng.pick(style.bank),
          x - 0.15,
          h + 0.13,
          z - 0.11,
          r * 1.5,
          r * 0.81,
          r * 1.27,
          0.18,
          rng.next(),
        );
      }
    }
  }
  if (plan.id === 'ibaraki' || plan.id === 'nagano') suspensionRails(plan, rocks);
  const stone = new T.MeshLambertMaterial({ vertexColors: true });
  const { lights, animate } = props.finish();
  const threads = falls.finish(new T.MeshBasicMaterial());
  lights.add(threads, ripples);
  return {
    walls: clearChests(rocks.finish(stone), plan, 0.72),
    stone,
    lights,
    ripples,
    animate(t: number) {
      animate(t);
      threads.position.y = -0.29 * ((t * 2.4) % 1) + 0.073;
      ripples.position.z = 0.085 * Math.sin(t * 1.7);
      ripples.material.opacity = 0.59 + 0.21 * Math.sin(t * 2.52);
    },
  };
}

export function buildGorge(scene: T.Scene, plan: DungeonPlan) {
  const { walls, stone, lights, animate } = gorgeStone(plan);
  const floor = gorgeFloor(plan);
  scene.add(walls, lights, floor);
  return { stone, floor: floor.material, animate };
}
