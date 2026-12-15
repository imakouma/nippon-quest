import * as T from 'three';
import type { Scenery } from './scenery';

const box = new T.BoxGeometry();
const pole = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const stone = new T.DodecahedronGeometry(0.5);
const pottery = new T.CylinderGeometry(0.5, 0.34, 1, 12);
const straw = new T.CylinderGeometry(0.34, 0.5, 1, 16);
const clay = 0xb86237;
const earth = 0x814429;
const dark = 0x3d2a26;
const wood = 0xa96436;
const strawGold = 0xefba6a;

// Sannai-Maruyama's Tiled rectangles start at the north-west corner. Here x,z are
// footprint centres and w,d include every solid tile underneath each building.
export function addStructure(
  s: Scenery,
  kind: string,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
) {
  if (kind === 'tateana' || kind === 'longhouse') {
    s.put(pole, earth, x, y + 0.12, z, w * 0.9, 0.24, d * 0.9);
    for (let tier = 0; tier < 5; tier++) {
      const scale = 1 - tier * 0.15;
      s.put(
        straw,
        tier % 2 ? 0xd89b4d : strawGold,
        x,
        y + 0.32 + tier * 0.224,
        z,
        w * scale,
        0.34,
        d * scale,
      );
    }
    s.put(pole, earth, x, y + 1.39, z, w * 0.27, 0.14, 0.47);
    s.put(pole, dark, x, y + 1.465, z, w * 0.21, 0.02, 0.3);
    for (const door of kind === 'longhouse' ? [-0.82, 0.82] : [0]) {
      s.put(box, earth, x + door, y + 0.29, z + 0.815, 0.59, 0.58, 0.46);
      s.put(box, dark, x + door, y + 0.26, z + 1.05, 0.41, 0.52, 0.03);
      s.put(box, strawGold, x + door, y + 0.59, z + 0.85, 0.72, 0.13, 0.63, 0, 0, 0.22);
    }
  } else if (kind === 'takayuka' || kind === 'yagura') {
    const tower = kind === 'yagura';
    const top = tower ? 3.42 : 0.94;
    for (const dx of tower ? [-1, 0, 1] : [-0.61, 0.61]) {
      for (const side of [-1, 1]) {
        const legZ = z + side * d * 0.31;
        const size = tower ? 0.31 : 0.16;
        s.put(pole, earth, x + dx, y + top / 2, legZ, size, top, size);
        s.put(pole, strawGold, x + dx, y + top - 0.26, legZ, 0.38, 0.085, 0.38);
      }
    }
    for (const floor of tower ? [1, 2.07, 3.14] : [0.93]) {
      s.put(box, dark, x, y + floor - 0.08, z, w * 0.89, 0.115, d * 0.75);
      for (let plank = 0; plank < 9; plank++) {
        s.put(
          box,
          plank % 2 ? wood : 0xc98849,
          x + (plank - 4) * w * 0.103,
          y + floor,
          z,
          w * 0.099,
          0.1,
          d * 0.79,
        );
      }
    }
    if (!tower) {
      s.put(box, wood, x, y + 1.28, z, 1.47, 0.63, 1.25);
      for (let i = -3; i <= 3; i++) s.put(box, earth, x + i * 0.235, y + 1.28, z + 0.63, 0.044, 0.64, 0.04);
      s.put(box, dark, x, y + 1.23, z + 0.65, 0.38, 0.49, 0.05);
      for (const side of [-1, 1]) {
        s.put(box, strawGold, x + side * 0.48, y + 1.82, z, 1.23, 0.22, 1.68, -side * 0.68);
      }
      s.put(box, earth, x, y + 2.23, z, 0.24, 0.22, 1.71);
    }
    const ladderZ = z + d * 0.4 + 0.07;
    for (const side of [-1, 1]) s.put(box, wood, x + side * 0.16, y + top / 2, ladderZ, 0.053, top, 0.065);
    for (let step = 0.16; step < top; step += 0.17)
      s.put(box, strawGold, x, y + step, ladderZ, 0.35, 0.05, 0.08);
  } else if (kind === 'stones') {
    for (const [radius, count] of [
      [1.23, 15],
      [0.66, 8],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        s.put(
          stone,
          i % 2 ? 0x99938b : 0xc2b79a,
          x + Math.cos(a) * radius,
          y + 0.13,
          z + Math.sin(a) * radius,
          0.39,
          0.38,
          0.35,
          a,
        );
      }
    }
    s.put(stone, 0x7b736a, x, y + 0.42, z, 0.49, 1.13, 0.45);
  } else if (kind === 'doki') {
    s.put(pottery, clay, x, y + 0.43, z, 0.65, 0.86, 0.65);
    for (let band = 1; band <= 4; band++) {
      const size = 0.48 + band * 0.065;
      s.put(pole, band === 4 ? earth : 0xf19e63, x, y + band * 0.21, z, size, 0.07, size);
    }
    s.put(pole, dark, x, y + 0.879, z, 0.55, 0.014, 0.55);
  } else if (kind === 'dogu') {
    s.put(pole, earth, x, y + 0.1, z, 1.52, 0.2, 1.22);
    s.put(pottery, clay, x, y + 0.79, z, 0.88, 1.18, 0.49);
    s.put(box, clay, x, y + 1.09, z, 1.52, 0.37, 0.33);
    s.put(stone, 0xda7946, x, y + 1.65, z, 0.95, 0.94, 0.62);
    for (const side of [-1, 1]) {
      s.put(pole, strawGold, x + side * 0.19, y + 1.68, z + 0.25, 0.22, 0.11, 0.22, 0, 0, Math.PI / 2);
      s.put(pole, dark, x + side * 0.19, y + 1.68, z + 0.31, 0.117, 0.03, 0.117, 0, 0, Math.PI / 2);
      s.put(box, strawGold, x + side * 0.11, y + 0.81, z + 0.18, 0.39, 0.058, 0.078, side * 0.79);
    }
    s.put(stone, dark, x, y + 1.48, z + 0.25, 0.14, 0.11, 0.07);
  }
}
