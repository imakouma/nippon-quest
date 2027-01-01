import { clearChests } from './chestClearance';
import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { Scenery } from '../scenery';
import { basalt } from './basalt';
import { cavernProps } from './cavernProps';
import { forestFloor } from './forestFloor';
import type { DungeonPlan } from './plan';

// Four pale joints and their narrow shaded lips share a single instanced stalk.
function bambooCulm() {
  const profile = [new T.Vector2(0.5, 0)];
  for (let k = 1; k <= 4; k++) {
    const h = k / 4;
    profile.push(new T.Vector2(0.46, h - 0.035), new T.Vector2(0.54, h - 0.018), new T.Vector2(0.5, h));
  }
  profile.push(new T.Vector2(0, 1));
  const culm = new T.LatheGeometry(profile, 6);
  const colors = [];
  for (let i = 0; i < culm.attributes.position!.count; i++) {
    const row = i % profile.length;
    if (row === 0 || row === profile.length - 1) colors.push(0.33, 0.48, 0.38);
    else if (row % 3 === 2) colors.push(2.6, 1.66, 1.32);
    else if (row % 3 === 1) colors.push(0.52, 0.68, 0.58);
    else colors.push(1.21, 1.1, 0.88);
  }
  culm.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return culm;
}

export function forestGrove(plan: DungeonPlan) {
  const { id, width, height, wall, decor } = plan;
  const sagano = id === 'kyoto';
  const rng = createRng(id + ':grove');
  const moss = createRng(id + ':moss');
  const grove = new Scenery();
  const props = cavernProps(grove);
  const { pebble } = props;
  const culm = bambooCulm();
  const bank = basalt(3);
  const branch = new T.CylinderGeometry(0.36, 0.5, 1, 7);
  const leaf = new T.OctahedronGeometry(0.5);
  for (const g of [branch, leaf])
    g.setAttribute(
      'color',
      new T.BufferAttribute(new Float32Array(g.attributes.position!.count * 3).fill(1), 3),
    );
  const greens = sagano ? [0x62a342, 0x79b847, 0x98c545] : [0x508b44, 0x739f39, 0x89ae4e];

  function bamboo(x: number, y: number, z: number, h: number, radius: number) {
    const yaw = rng.next() * Math.PI;
    grove.put(culm, rng.pick([0x76a934, 0x93b946, 0x559739]), x, y, z, radius, h, radius);
    for (const side of [-1, 1]) {
      const angle = yaw + (side === 1 ? 0 : Math.PI);
      const length = Math.min(h * 0.42, 0.61);
      const level = y + h * (side === 1 ? 0.97 : 0.72);
      for (let j = -1; j <= 1; j++) {
        const a = angle + j * 0.46;
        const dx = Math.cos(a) * length * 0.45,
          dz = Math.sin(a) * length * 0.45;
        const tilt = 0.19 + 0.43 * j;
        grove.put(
          leaf,
          rng.pick(greens),
          x + dx,
          level + tilt * length * 0.45,
          z + dz,
          length,
          0.064,
          length * 0.33,
          tilt,
          -a,
        );
      }
    }
  }

  // Yashima's leaning coastal pines carry offset pads of needles on forked boughs.
  function pine(x: number, y: number, z: number, h: number) {
    const sign = rng.chance(0.5) ? 1 : -1;
    const lean = sign * 0.145;
    grove.put(branch, 0x694534, x + (lean * h) / 2, y + h / 2, z, 0.19, h, 0.18, -lean);
    for (const s of [-1, 1]) {
      const level = y + h * (0.63 + s * 0.091);
      const px = x + h * lean * 0.55;
      grove.put(branch, 0x75492f, px + s * 0.16, level - 0.09, z, 0.118, 0.48, 0.11, -s * 0.94);
      grove.put(
        pebble,
        s === sign ? 0x357349 : 0x205e49,
        px + s * 0.33,
        level + 0.05,
        z,
        0.87,
        0.42,
        0.82,
        s * 0.12,
      );
    }
    grove.put(pebble, 0x337f4c, x + h * lean, y + h, z, 1.18, 0.54, 0.94);
    grove.put(pebble, 0x69a94a, x + h * lean - 0.09, y + h + 0.16, z - 0.035, 0.85, 0.37, 0.71);
  }

  function root(x: number, z: number) {
    grove.put(branch, 0x78523a, x, 0.26, z, 0.58, 0.58, 0.59);
    grove.put(branch, 0xe5b772, x, 0.55, z, 0.41, 0.024, 0.41);
    grove.put(branch, 0xb0743f, x, 0.571, z, 0.23, 0.021, 0.23);
    for (let n = 0; n < 5; n++) {
      const a = (n * Math.PI * 2) / 5;
      grove.put(
        pebble,
        0x845233,
        x + 0.28 * Math.cos(a),
        0.13,
        z + 0.28 * Math.sin(a),
        0.5,
        0.23,
        0.17,
        -0.6,
        -a,
      );
    }
    grove.put(pebble, 0x85b241, x - 0.18, 0.43, z + 0.11, 0.27, 0.28, 0.38);
  }

  function nearPath(x: number, z: number, radius: number) {
    for (let dx = -radius; dx <= radius; dx++)
      for (let dz = -radius; dz <= radius; dz++) if (!wall(x + dx, z + dz)) return true;
    return false;
  }

  for (let z = -3; z < height + 3; z++) {
    for (let x = -3; x < width + 3; x++) {
      if (!wall(x, z)) {
        const prop = decor[z * width + x]!;
        if (prop === 266) {
          for (const dx of [-1, 0, 1])
            bamboo(x + dx * 0.215, 0, z + Math.abs(dx) * 0.12, dx ? 0.71 + dx * 0.12 : 1.21, 0.16);
        } else if (prop === 267) root(x, z);
        else if (prop) props.add(prop, x, z);
        continue;
      }
      // Keep the first row low on every side so turning the camera never hides a walker.
      const edge = nearPath(x, z, 1);
      const scale = !edge && nearPath(x, z, 2) ? 0.52 : 1;
      const h = (edge ? 0.25 : 0.44) + 0.12 * rng.next();
      grove.put(bank, sagano ? 0x845738 : 0x887164, x, -0.08, z, 1.12, h + 0.09, 1.12);
      grove.put(
        bank,
        edge ? rng.pick(greens) : sagano ? 0x448047 : 0x365c3e,
        x,
        h - 0.086,
        z,
        1.13,
        0.236,
        1.13,
      );
      if (edge) {
        const tone = rng.pick(greens);
        const dx = (moss.next() - 0.5) * 0.32;
        const dz = (moss.next() - 0.5) * 0.32;
        grove.put(
          pebble,
          tone,
          x + dx,
          h + 0.11,
          z + dz,
          0.75 + moss.next() * 0.42,
          0.32 + moss.next() * 0.23,
          0.74 + moss.next() * 0.29,
          dx,
          rng.next(),
        );
        if (rng.chance(0.6))
          grove.put(
            pebble,
            sagano ? 0xadd44d : 0xb7bf50,
            x - dx * 2,
            h + 0.24,
            z - dz * 2,
            0.41 + moss.next() * 0.3,
            0.29,
            0.5,
          );
      } else if (sagano) {
        bamboo(x - 0.18, h, z + 0.14, (1.2 + rng.next() * 1.14) * scale, 0.18);
        if (rng.chance(0.65)) bamboo(x + 0.24, h, z - 0.19, (0.83 + rng.next() * 1.12) * scale, 0.13);
      } else if ((x + z) % 2 === 0 || rng.chance(0.2)) {
        pine(x, h, z, (0.92 + rng.next() * 0.93) * scale);
      } else {
        grove.put(pebble, 0x386c46, x, h + 0.11, z, 1.35, 0.77, 1.3);
      }
    }
  }
  const stone = new T.MeshLambertMaterial({ vertexColors: true });
  return { stone, walls: clearChests(grove.finish(stone), plan), ...props.finish() };
}

export function buildForest(scene: T.Scene, plan: DungeonPlan) {
  const { walls, stone, lights, animate } = forestGrove(plan);
  const floor = forestFloor(plan);
  scene.add(walls, lights, floor);
  return { stone, floor: floor.material, animate };
}
