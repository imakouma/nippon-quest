import { Color, ExtrudeGeometry, Shape, Vector2 } from 'three';
import { TOWN_ROOFS } from '../../src/rendering/overworld/townView';
import type { House, Service } from './interior/plan';
import { roof as hippedRoof } from './keijiTemples';
import { Model, ivory, sides } from './model';

const timber = 0x704632,
  oak = 0xb5794b,
  brass = 0xefb859,
  slate = 0x43546a;
const roofIds = new Set<number>(TOWN_ROOFS);
const plaster = 0xffe9be,
  blue = 0x608faa,
  dark = 0x382d2b;
const triangle = new ExtrudeGeometry(
  new Shape([new Vector2(-0.5, 0), new Vector2(0.5, 0), new Vector2(0, 1)]),
  { depth: 1, bevelEnabled: false },
).translate(0, 0, -0.5);

function gable(m: Model, y: number, w: number, d: number, rise: number, color: number, across = false) {
  const roof = new Model();
  if (across) [w, d] = [d, w];
  roof.part(triangle, plaster, 0, 0, 0, w * 0.93, rise, d * 0.94);
  const pitch = Math.atan2(rise, w / 2),
    slope = Math.hypot(rise, w / 2);
  const tiles = [-0.025, -0.01, 0.014, 0.032].map((light) =>
    new Color(color).offsetHSL(0, 0, light).getHex(),
  );
  for (const s of sides) {
    roof.box(color, (s * w) / 4, rise / 2, 0, slope, 0.115, d).rotation.z = -s * pitch;
    // Lap four courses down each slope. Stagger the joints and clip the two end tiles at the eaves.
    const span = d / 9;
    for (let row = 0; row < 4; row++) {
      const t = (row + 0.5) / 4;
      for (let col = 0; col <= 9; col++) {
        const start = Math.max(0, col - (row % 2) / 2);
        const end = Math.min(9, col + 1 - (row % 2) / 2);
        if (end <= start) continue;
        roof.box(
          tiles[(col * 3 + row + (col % 3)) % tiles.length]!,
          (s * w * t) / 2,
          rise * (1 - t) + 0.075,
          -d / 2 + ((start + end) * span) / 2,
          slope / 4 - 0.013,
          0.072,
          (end - start) * span - 0.012,
        ).rotation.z = -s * pitch;
      }
    }
    roof.box(timber, s * w * 0.488, 0, 0, 0.08, 0.145, d);
  }
  roof.box(color, 0, rise + 0.035, 0, 0.205, 0.155, d);
  if (across) roof.rotation.y = Math.PI / 2;
  roof.position.y = y;
  m.add(roof);
}

function window(m: Model, x: number, y: number, z: number, w: number, h: number, light = 0xfbd99b) {
  m.box(timber, x, y, z, w, h, 0.08);
  m.box(light, x, y, z + 0.045, w - 0.11, h - 0.11, 0.035);
  m.box(0xffe4b6, x, y + h * 0.24, z + 0.065, w - 0.13, h * 0.25, 0.015);
  m.box(timber, x, y - h / 2, z + 0.03, w + 0.08, 0.065, 0.16);
  m.box(oak, x, y, z + 0.081, 0.045, h, 0.04);
  m.box(oak, x, y + 0.05, z + 0.081, w, 0.04, 0.04);
}

function shell(m: Model, h: number, color: number, door: number) {
  m.box(0x928473, 0, 0.105, -0.095, 4.83, 0.21, 3.69);
  for (const s of sides) {
    for (let i = -4; i <= 4; i++) {
      m.box(i % 3 === 0 ? 0xa89b85 : 0xbfb096, i * 0.52, 0.095, -0.095 + s * 1.848, 0.501, 0.13, 0.026);
    }
  }
  m.box(color, 0, h / 2 + 0.12, -0.12, 4.68, h, 3.57);
  for (const s of sides) {
    m.box(timber, s * 2.32, h / 2 + 0.12, 1.66, 0.11, h, 0.095);
    m.box(timber, s * 2.32, h / 2 + 0.12, -1.89, 0.11, h, 0.095);
    for (const z of [-0.96, 0.62]) {
      m.box(timber, s * 2.347, 1.01, z, 0.08, 0.83, 0.91);
      m.box(blue, s * 2.391, 1.02, z, 0.035, 0.69, 0.78);
      m.box(oak, s * 2.413, 1.02, z, 0.033, 0.73, 0.047);
    }
    window(m, s * 1.53, 1.02, 1.68, 1.05, 0.82);
  }
  m.box(timber, 0, h + 0.09, -0.12, 4.8, 0.15, 3.65);
  m.box(oak, 0, 0.35, -0.12, 4.72, 0.16, 3.61);
  m.box(dark, door, 0.86, 1.696, 1.12, 1.5, 0.1).name = 'door';
  for (const s of sides) {
    m.box(oak, door + s * 0.246, 0.845, 1.756, 0.454, 1.37, 0.045);
    m.box(0xeacb9c, door + s * 0.246, 1.12, 1.782, 0.331, 0.65, 0.025);
    m.box(timber, door + s * 0.246, 1.17, 1.806, 0.344, 0.049, 0.025);
  }
  m.box(0xc8b296, door, 0.075, 1.8, 1.34, 0.15, 0.32);
}

function lantern(m: Model, x: number, y: number) {
  m.oval(0xffbd62, x, y, 1.78, 0.31, 0.43, 0.31);
  for (const s of sides) m.post(timber, x, y + s * 0.195, 1.78, 0.224, 0.061);
}

const dwellings = [
  { wall: 0xffdbac, roof: 0xa84e3c, height: 1.76 },
  { wall: 0xd5dfd7, roof: 0x526f83, height: 2.21 },
  { wall: 0xd9b183, roof: 0x947047, height: 1.8 },
  { wall: 0xf5dcba, roof: 0x536958, height: 1.94 },
] as const;

function home(m: Model, family: number, door: number) {
  const style = dwellings[family]!;
  shell(m, style.height, style.wall, door);
  if (family === 0 || family === 2) {
    hippedRoof(m, 0, style.height + 0.15, -0.015, 4.84, 3.85, family === 2 ? 1.29 : 0.83, style.roof);
  } else gable(m, style.height + 0.16, 4.82, 3.86, family === 1 ? 1.03 : 0.86, style.roof, family === 3);
  if (family === 2) {
    m.box(0x746451, -1.25, 2.99, -0.48, 0.47, 1.12, 0.47);
    m.box(dark, -1.25, 3.56, -0.48, 0.61, 0.15, 0.61);
  }
  for (const s of sides) {
    if (family === 1) window(m, s * 1.02, 1.975, 1.68, 0.77, 0.35, blue);
    if (family === 0 || family === 3) {
      m.box(oak, s * 1.52, 0.64, 1.786, 0.94, 0.228, 0.26);
      for (const n of [-1, 0, 1])
        m.oval(family === 0 ? 0xd4726d : 0x739147, s * 1.52 + n * 0.28, 0.81, 1.79, 0.215, 0.22, 0.18);
    }
  }
}

function shop(m: Model, door: number) {
  shell(m, 1.95, 0xecc28b, door);
  gable(m, 2.08, 4.83, 3.83, 0.91, 0xa74832, true);
  // A striped market canopy, bushel boxes and an apple finial above the ridge.
  for (let n = -4; n <= 4; n++)
    m.box(n % 2 ? ivory : 0x557b48, n * 0.485, 1.715, 1.69, 0.49, 0.083, 0.55).rotation.x = 0.28;
  for (const s of sides) {
    m.box(oak, s * 1.52, 0.52, 1.74, 1.12, 0.42, 0.39);
    m.box(0xe5b26b, s * 1.52, 0.64, 1.93, 1.15, 0.105, 0.048);
    for (let i = -2; i <= 2; i++)
      m.oval(i % 3 ? 0xc93c32 : 0xe8ad41, s * 1.52 + i * 0.203, 0.77, 1.81, 0.231, 0.213, 0.226);
  }
  m.post(timber, 0, 3.055, 0, 0.49, 0.185);
  m.oval(0xcb3f32, 0, 3.36, 0, 0.81, 0.68, 0.61);
  m.post(timber, 0.035, 3.694, 0, 0.071, 0.221).rotation.z = -0.19;
  m.oval(0x628347, 0.165, 3.713, 0, 0.37, 0.126, 0.18).rotation.z = 0.36;
}

function inn(m: Model, door: number) {
  shell(m, 2.52, 0xf3d5a7, door);
  hippedRoof(m, 0, 2.67, -0.04, 4.82, 3.79, 0.95, 0x415b76);
  for (const x of [-1.6, -0.55, 0.55, 1.6]) window(m, x, 2.04, 1.67, 0.88, 0.57);
  m.box(oak, 0, 1.76, 1.792, 4.31, 0.102, 0.34);
  for (let i = -8; i <= 8; i++) m.box(timber, i * 0.245, 1.973, 1.91, 0.048, 0.35, 0.055);
  m.box(timber, 0, 2.16, 1.91, 4.14, 0.07, 0.075);
  for (const s of sides) {
    lantern(m, door + s * 0.811, 1.22);
    m.box(0x314b70, door + s * 0.26, 1.476, 1.829, 0.49, 0.41, 0.056);
    m.box(0xe8b76f, door + s * 0.26, 1.327, 1.86, 0.48, 0.035, 0.02);
  }
}

function smith(m: Model, door: number) {
  shell(m, 1.75, 0xb57f57, door);
  gable(m, 1.91, 4.82, 3.85, 0.61, slate, true);
  m.box(0x9d5039, 1.34, 2.45, -0.58, 0.66, 2.62, 0.64);
  for (let n = 0; n < 4; n++) m.box(0x884333, 1.34, 2.68 + 0.26 * n, -0.58, 0.68, 0.059, 0.66);
  m.box(dark, 1.34, 3.81, -0.58, 0.78, 0.17, 0.76);
  m.box(0x553d36, 1.44, 0.74, 1.73, 1.24, 1.05, 0.33);
  m.box(0xe57838, 1.44, 0.61, 1.909, 0.78, 0.54, 0.047);
  for (const x of [1.23, 1.44, 1.65]) m.box(dark, x, 0.61, 1.943, 0.051, 0.58, 0.027);
}

function dex(m: Model, door: number) {
  shell(m, 2.17, 0xe6e0c9, door);
  gable(m, 2.3, 4.82, 3.84, 1.11, 0x376e6c);
  // An open field guide in the white front gable.
  for (const s of sides) {
    const cover = m.box(0x996236, s * 0.38, 2.763, 1.839, 0.77, 0.53, 0.083);
    cover.rotation.z = s * 0.16;
    m.box(ivory, s * 0.38, 2.79, 1.891, 0.71, 0.465, 0.038).rotation.z = cover.rotation.z;
    for (const y of [2.74, 2.85])
      m.box(oak, s * 0.38, y, 1.92, 0.49, 0.024, 0.021).rotation.z = cover.rotation.z;
  }
  for (const s of sides) window(m, s * 1.46, 1.23, 1.754, 1.32, 1.24, 0x83b8bc);
}

function arena(m: Model, door: number) {
  shell(m, 1.91, plaster, door);
  hippedRoof(m, 0, 2.03, 0, 4.84, 3.84, 0.72, 0x474559);
  m.box(timber, 0, 2.64, 0, 2.41, 0.76, 1.52);
  hippedRoof(m, 0, 3, 0, 2.87, 1.88, 0.61, 0x514854);
  for (const s of sides) {
    m.box(0x90372d, s * 1.57, 1.238, 1.772, 0.66, 1.56, 0.075);
    m.box(brass, s * 1.57, 1.32, 1.825, 0.287, 0.287, 0.05).rotation.z = Math.PI / 4;
    m.box(timber, s * 1.57, 2.03, 1.79, 0.83, 0.093, 0.125);
  }
}

function barber(m: Model, door: number) {
  shell(m, 1.91, 0xf0e0c1, door);
  m.box(0x397574, 0, 2.054, -0.03, 4.88, 0.204, 3.87);
  m.box(0x76a7a0, 0, 2.166, -0.03, 4.73, 0.074, 3.72);
  // Stepped shopfront parapet and red/white/blue barber pole.
  for (const [w, y] of [
    [4.65, 2.25],
    [3.12, 2.42],
    [1.92, 2.59],
  ] as const) {
    m.box(plaster, 0, y, 1.59, w, 0.32, 0.19);
    m.box(0x397574, 0, y + 0.17, 1.59, w + 0.09, 0.073, 0.23);
  }
  window(m, 1.49, 1.04, 1.746, 1.35, 1.19, 0xa2d4d8);
  const x = -1.56,
    z = 1.75;
  m.post(ivory, x, 1.32, z, 0.35, 1.59);
  for (let i = 0; i < 5; i++) {
    m.post(i % 2 ? blue : 0xbe443f, x, 0.73 + i * 0.29, z, 0.36, 0.13).rotation.z = -0.28;
  }
  for (const y of [0.47, 2.17]) m.oval(brass, x, y, z, 0.405, 0.208, 0.405);
}

function exchange(m: Model, door: number) {
  shell(m, 1.88, 0xffdbac, door);
  hippedRoof(m, 0, 2.01, 0, 4.84, 3.84, 0.71, 0xb2663c);
  // Stamp handle and layered base signal the reward counter from above.
  m.box(0x633047, 0, 2.76, -0.05, 1.19, 0.185, 0.79);
  m.box(oak, 0, 2.883, -0.05, 1.05, 0.12, 0.72);
  m.post(0x99473b, 0, 3.04, -0.05, 0.25, 0.27);
  m.oval(0xae5740, 0, 3.284, -0.05, 0.67, 0.37, 0.48);
  m.box(0xa44736, 1.5, 0.79, 1.78, 0.66, 0.88, 0.32);
  m.box(0x662c31, 1.5, 0.99, 1.95, 0.45, 0.08, 0.034);
}

const storefronts: Record<Service, (m: Model, door: number) => void> = {
  shop,
  inn,
  smith,
  dex,
  arena,
  barber,
  'review-exchange': exchange,
};

// Use the original wall row and roof depth, including the extra bay to the right in six-tile buildings.
export function appleTownHouse(house: House, tiles: readonly number[], width: number) {
  const wall = (tile: number | undefined) => tile === 19 || tile === 20;
  let left = house.x,
    right = house.x;
  while (left > 0 && wall(tiles[house.z * width + left - 1])) left--;
  while (right + 1 < width && wall(tiles[house.z * width + right + 1])) right++;
  let top = house.z;
  while (top > 0 && wall(tiles[(top - 1) * width + house.x])) top--;
  while (top > 0 && roofIds.has(tiles[(top - 1) * width + house.x]!)) top--;
  const cx = (left + right) / 2,
    cz = (top + house.z) / 2;
  const m = new Model();
  m.scale.set((right - left + 1) / 5, 1, (house.z - top + 1) / 4);
  m.position.set(cx, 0, cz);
  const door = (house.x - cx) / m.scale.x;
  if (house.role === 'home') home(m, house.family, door);
  else storefronts[house.role](m, door);
  return m;
}
