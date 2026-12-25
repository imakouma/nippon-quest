import * as T from 'three';
import type { Scenery } from './scenery';

const box = new T.BoxGeometry();
const pole = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const stone = new T.DodecahedronGeometry(0.5);
const pottery = new T.CylinderGeometry(0.5, 0.34, 1, 12);
const straw = new T.CylinderGeometry(0.405, 0.5, 1, 22);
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
    for (let tier = 0; tier < 7; tier++) {
      const scale = 1 - tier * 0.108;
      const base = y + 0.146 + tier * 0.178;
      s.put(straw, 0x8d582c, x, base + 0.052, z, w * scale, 0.124, d * scale);
      s.put(straw, tier % 2 ? 0xc38a42 : 0xd7a15b, x, base + 0.156, z, w * scale, 0.24, d * scale);
      // Rushes overhang the darker binding below each course of thatch.
      for (let i = 0; i < 33; i++) {
        const a = (i * Math.PI * 2) / 33 + tier * 0.16;
        const r = 0.489 * scale;
        const len = 0.14 + 0.089 * Math.sin(i * 53 + tier);
        s.put(
          box,
          i % 4 === 0 ? 0x996132 : 0xf2bf68,
          x + w * r * Math.sin(a),
          base + 0.098,
          z + d * r * Math.cos(a),
          0.038,
          len,
          0.026,
          0,
          a,
          -0.57,
        );
      }
    }
    s.put(pole, earth, x, y + 1.47, z, w * 0.27, 0.14, 0.47);
    s.put(pole, dark, x, y + 1.55, z, w * 0.21, 0.02, 0.3);
    for (const door of kind === 'longhouse' ? [-0.82, 0.82] : [0]) {
      s.put(box, earth, x + door, y + 0.29, z + 0.815, 0.59, 0.58, 0.46);
      s.put(box, dark, x + door, y + 0.26, z + 1.05, 0.41, 0.52, 0.03);
      s.put(box, strawGold, x + door, y + 0.59, z + 0.85, 0.72, 0.13, 0.63, 0, 0, 0.22);
      for (const side of [-1, 1])
        s.put(pole, wood, x + door + 0.271 * side, y + 0.28, z + 1.064, 0.072, 0.56, 0.072);
      for (let j = -4; j <= 4; j++)
        s.put(
          box,
          j % 2 ? 0xa76832 : 0xcb8f44,
          x + door + j * 0.079,
          y + 0.654,
          z + 0.862,
          0.057,
          0.042,
          0.666,
          0,
          0,
          0.22,
        );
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
      for (const side of [-1, 1]) {
        s.put(box, wood, x, y + floor - 0.153, z + side * d * 0.334, w * 0.952, 0.121, 0.132);
        for (const dx of tower ? [-1, 0, 1] : [-0.61, 0.61]) {
          s.put(
            pole,
            0x58341f,
            x + dx,
            y + floor - 0.229,
            z + side * d * 0.31,
            tower ? 0.36 : 0.211,
            0.169,
            tower ? 0.36 : 0.211,
          );
          s.put(
            pole,
            0xd7aa64,
            x + dx,
            y + floor - 0.231,
            z + side * d * 0.31,
            tower ? 0.367 : 0.221,
            0.063,
            tower ? 0.367 : 0.221,
          );
        }
      }
      for (let plank = 0; plank < 9; plank++) {
        s.put(
          box,
          [0xb87943, 0xbd834b, 0xaa6938, 0xd09355][plank % 4]!,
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
        for (let j = -9; j <= 9; j++) {
          s.put(
            box,
            j % 3 ? 0xd59e55 : 0xc58746,
            x + side * 0.556,
            y + 1.912,
            z + j * 0.089,
            1.262,
            0.052,
            0.082,
            -side * 0.68,
          );
        }
        for (const end of [-1, 1])
          s.put(box, earth, x + side * 0.48, y + 1.819, z + end * 0.842, 1.29, 0.119, 0.066, -side * 0.68);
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
