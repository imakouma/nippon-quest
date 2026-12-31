import { CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry } from 'three';
import type { House } from './interior/plan';
import { roof as hipRoof } from './keijiTemples';
import { Model, sides, slate } from './model';

const timber = 0x553626,
  honey = 0xb98550,
  paper = 0xffdf9f,
  iron = 0x343b40;
const gableEnd = new ExtrudeGeometry(new Shape().moveTo(-0.5, 0).lineTo(0, 1).lineTo(0.5, 0).closePath(), {
  depth: 1,
  bevelEnabled: false,
})
  .translate(0, 0, -0.5)
  .rotateY(Math.PI / 2);
const bowl = new CylinderGeometry(0.5, 0.25, 1, 16);
const handle = new TorusGeometry(0.5, 0.055, 6, 20, Math.PI);

// All four miniatures face +Z. Group coordinates cover a six-by-five lot.
function gable(m: Model, y: number, rise: number, z: number, w: number, d: number, tile: number) {
  m.part(gableEnd, honey, 0, y, z, w * 0.96, rise, d * 0.96);
  const slope = Math.hypot(d / 2, rise);
  for (const s of sides) {
    const angle = s * Math.atan2(rise, d / 2);
    m.box(tile, 0, y + rise / 2, z + (s * d) / 4, w, 0.12, slope).rotation.x = angle;
    for (let pan = -4; pan <= 4; pan++)
      m.box(tile, (pan * w) / 9.5, y + rise / 2 + 0.059, z + (s * d) / 4, 0.069, 0.08, slope).rotation.x =
        angle;
    for (let row = 1; row <= 4; row++) {
      const t = row / 4 - 0.04;
      m.box(tile, 0, y + rise * (1 - t) + 0.07, z + (s * t * d) / 2, w, 0.047, 0.075).rotation.x = angle;
    }
  }
  m.box(tile, 0, y + rise + 0.07, z, w + 0.03, 0.135, 0.135);
}

function window(m: Model, x: number, y: number, z: number, w: number, h: number, light: number) {
  m.box(timber, x, y, z, w, h, 0.09);
  m.box(light, x, y, z + 0.05, w - 0.12, h - 0.12, 0.037);
  for (const side of sides) m.box(honey, x + (side * w) / 6, y, z + 0.08, 0.04, h - 0.09, 0.035);
  m.box(honey, x, y + h * 0.09, z + 0.08, w - 0.09, 0.048, 0.035);
  m.box(timber, x, y - h / 2, z, w + 0.12, 0.065, 0.18);
}

function shell(m: Model, door: number, h: number, plaster: number) {
  m.box(0x867767, 0, 0.12, -0.09, 5.64, 0.24, 4.42);
  m.box(plaster, 0, 0.18 + h / 2, -0.09, 5.54, h, 4.26);
  m.box(timber, 0, 0.34, -0.09, 5.61, 0.17, 4.35);
  for (const x of [-2.72, 2.72]) {
    for (const z of [-2.17, 2.02]) m.box(timber, x, 0.18 + h / 2, z, 0.12, h, 0.12);
    for (const z of [-1.15, 0.55]) {
      m.box(timber, x * 1.02, 1.02, z, 0.09, 0.83, 1.02);
      m.box(paper, x * 1.035, 1.02, z, 0.052, 0.69, 0.88);
      m.box(timber, x * 1.045, 1.02, z, 0.037, 0.71, 0.049);
    }
  }
  m.box(timber, 0, h + 0.16, -0.09, 5.63, 0.13, 4.32);
  m.box(timber, door, 0.98, 2.065, 1.2, 1.66, 0.09).name = 'door';
  for (const s of sides) {
    m.box(honey, door + s * 0.263, 0.98, 2.12, 0.49, 1.53, 0.05);
    m.box(paper, door + s * 0.263, 1.14, 2.15, 0.37, 0.85, 0.035);
    m.box(timber, door + s * 0.263, 1.18, 2.18, 0.38, 0.042, 0.024);
  }
  m.box(0xd5bc95, door, 0.085, 2.2, 1.44, 0.17, 0.42);
}

function inn(m: Model, door: number) {
  shell(m, door, 2.83, 0xf2dfb8);
  hipRoof(m, 0, 3.02, -0.03, 5.86, 4.76, 1.08, 0x405575);
  for (const x of [-2, -0.67, 0.67, 2]) window(m, x, 2.38, 2.045, 1.11, 0.78, paper);
  m.box(honey, 0, 1.94, 2.17, 5.27, 0.11, 0.51);
  for (let i = -10; i <= 10; i++) m.box(timber, i * 0.245, 2.13, 2.37, 0.054, 0.36, 0.06);
  m.box(timber, 0, 2.33, 2.37, 5.12, 0.074, 0.085);
  for (const s of sides) {
    const x = door + s * 0.88;
    m.oval(0xf5b858, x, 1.38, 2.21, 0.34, 0.52, 0.32);
    for (const edge of sides) m.post(timber, x, 1.38 + edge * 0.236, 2.21, 0.23, 0.063);
    m.box(0x314b72, door + s * 0.26, 1.58, 2.23, 0.48, 0.41, 0.055);
  }
  window(m, 1.83, 1.11, 2.04, 1.24, 0.96, paper);
}

function soba(m: Model, door: number) {
  const lacquer = 0xa93626;
  shell(m, door, 1.96, 0xdfbd88);
  gable(m, 2.13, 0.84, -0.04, 5.88, 4.72, 0x8b4933);
  // Stacked lacquer bowls and chopsticks read as a soba shop from the high walking camera.
  for (let i = 0; i < 3; i++) {
    m.part(bowl, lacquer, 0, 3.03 + i * 0.13, -0.04, 1.01, 0.29, 1.01);
    m.post(0x63291f, 0, 3.17 + i * 0.13, -0.04, 1.02, 0.042);
  }
  m.oval(0xe5bb78, 0, 3.445, -0.04, 0.85, 0.14, 0.84);
  for (const s of sides) m.beam(honey, [s * 0.1, 3.45, -0.04], [0.5 + s * 0.1, 4.04, -0.15], 0.054);
  for (let i = -2; i <= 2; i++) {
    m.box(lacquer, door + i * 0.36, 1.63, 2.26, 0.338, 0.59, 0.06);
    m.box(0xf1be72, door + i * 0.36, 1.43, 2.3, 0.338, 0.04, 0.028);
  }
  window(m, 1.73, 1.28, 2.04, 1.6, 0.77, paper);
  m.box(timber, 1.72, 0.49, 2.16, 1.56, 0.66, 0.54);
  for (const x of [1.27, 1.75, 2.18])
    for (let i = 0; i < 3; i++) m.part(bowl, lacquer, x, 0.88 + i * 0.072, 2.18, 0.39, 0.13, 0.35);
}

function foundry(m: Model, door: number) {
  shell(m, door, 1.91, 0xb38e73);
  gable(m, 2.08, 0.54, -0.04, 5.84, 4.72, slate);
  m.box(0x8d4a39, 1.57, 2.81, -0.62, 0.83, 2.24, 0.81);
  for (let i = 0; i < 5; i++) m.box(0xb57656, 1.57, 2.69 + i * 0.26, -0.62, 0.85, 0.044, 0.83);
  m.box(iron, 1.57, 4, -0.62, 1, 0.17, 0.98);
  m.box(0x282f36, 1.81, 0.77, 2.13, 1.43, 1.19, 0.33);
  m.box(0xdf883e, 1.81, 0.65, 2.31, 1.11, 0.65, 0.035);
  for (const x of [1.45, 1.8, 2.15]) m.box(iron, x, 0.65, 2.35, 0.065, 0.72, 0.034);
  // A cast-iron kettle projects from the eave above the display hearth.
  m.box(timber, 1.81, 1.47, 2.13, 1.52, 0.1, 0.55);
  m.oval(iron, 1.79, 1.7, 2.12, 0.83, 0.49, 0.49);
  m.part(handle, iron, 1.79, 1.88, 2.12, 0.7, 0.82, 0.75);
  m.post(0x50565b, 1.79, 1.92, 2.12, 0.52, 0.067);
  m.beam(iron, [2.1, 1.7, 2.12], [2.35, 1.93, 2.12], 0.135);
}

function barber(m: Model, door: number) {
  const mint = 0x448983,
    china = 0xffefe0;
  shell(m, door, 2.03, 0xffe8c8);
  m.box(mint, 0, 2.23, -0.03, 5.87, 0.23, 4.74);
  m.box(0x78ada4, 0, 2.37, -0.03, 5.64, 0.08, 4.5);
  for (const [w, h] of [
    [5.42, 2.43],
    [3.72, 2.65],
    [2.23, 2.87],
  ] as const) {
    m.box(china, 0, h, 1.97, w, 0.28, 0.2);
    m.box(mint, 0, h + 0.15, 1.97, w + 0.11, 0.082, 0.25);
  }
  window(m, 1.63, 1.08, 2.045, 1.92, 1.28, 0x9dd5d8);
  const x = 1.03,
    z = 2.22;
  m.post(china, x, 1.39, z, 0.34, 1.58);
  for (let i = 0; i < 6; i++)
    m.post(i % 2 ? 0xbf4239 : 0x4d7da4, x, 0.77 + i * 0.237, z, 0.35, 0.113).rotation.z = -0.29;
  for (const y of [0.54, 2.24]) m.oval(honey, x, y, z, 0.41, 0.21, 0.4);
}

const builders: Partial<Record<House['role'], (m: Model, door: number) => void>> = {
  inn,
  shop: soba,
  smith: foundry,
  barber,
};

export function moriokaShopfront(house: House, tiles: readonly number[], width: number) {
  const build = builders[house.role];
  if (!build) return;
  const { x, z } = house;
  const wall = (tile: number | undefined) => tile === 19 || tile === 20;
  let left = x,
    right = x,
    top = z;
  while (left > 0 && wall(tiles[z * width + left - 1])) left--;
  while (right < width - 1 && wall(tiles[z * width + right + 1])) right++;
  while (top > 0 && wall(tiles[(top - 1) * width + x])) top--;
  const roofTile = tiles[(top - 1) * width + x];
  while (top > 0 && tiles[(top - 1) * width + x] === roofTile) top--;
  const cx = (left + right) / 2,
    cz = (top + z) / 2;
  const m = new Model();
  m.scale.set((right - left + 1) / 6, 1, (z - top + 1) / 5);
  m.position.set(cx, 0, cz);
  build(m, (x - cx) / m.scale.x);
  return m;
}
