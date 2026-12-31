import { ExtrudeGeometry, Shape } from 'three';
import type { House } from './interior/plan';
import { roof as hipRoof } from './keijiTemples';
import { glass, ivory, Model, sides, silver } from './model';

const cedar = 0x78472e;
const maple = 0xe3b477;
const indigo = 0x304666;
const jade = 0x357567;
const vermilion = 0xb64732;
const yellow = 0xffdc98;

function pane(m: Model, x: number, y: number, z: number, w: number, h: number, frame: number, light: number) {
  m.box(frame, x, y, z, w, h, 0.08);
  m.box(light, x, y, z + 0.047, w - 0.09, h - 0.09, 0.035);
  m.box(frame, x, y, z + 0.07, 0.045, h - 0.06, 0.035);
}

function shell(m: Model, h: number, wall: number, frame: number) {
  m.box(wall, 0, h / 2, -0.08, 3.72, h, 4.5);
  m.box(frame, 0, 0.14, -0.06, 3.76, 0.28, 4.56);
  for (const x of [-1.8, 1.8]) {
    m.box(frame, x, h / 2, 2.18, 0.1, h, 0.08);
    for (const z of [-1.35, 0, 1.35]) {
      m.box(frame, x * 1.039, 1.09, z, 0.055, 0.79, 0.89);
      m.box(glass, x * 1.05, 1.09, z, 0.042, 0.66, 0.77);
    }
  }
  const door = m.box(frame, 0.5, 0.86, 2.21, 0.94, 1.67, 0.09);
  door.name = 'door';
  m.box(0x84634d, 0.5, 0.81, 2.26, 0.78, 1.48, 0.04);
  pane(m, 0.5, 1.05, 2.28, 0.68, 0.76, frame, 0xaac7be);
  m.box(yellow, 0.79, 0.68, 2.32, 0.044, 0.16, 0.055);
  m.box(0xc6b396, 0.5, 0.055, 2.31, 1.12, 0.11, 0.31);
}

// Tapered bamboo-leaf outline of a sasakamaboko, seen above the grill and in the sign.
const leaf = new ExtrudeGeometry(
  new Shape().moveTo(-0.5, 0).quadraticCurveTo(0, 0.72, 0.5, 0).quadraticCurveTo(0, -0.72, -0.5, 0),
  { depth: 0.06, bevelEnabled: false },
);
function fishCakeShop(m: Model) {
  shell(m, 1.96, 0xf1ddba, cedar);
  hipRoof(m, 0, 1.95, -0.02, 3.85, 4.72, 0.74, jade);
  const counterX = -0.86;
  pane(m, counterX, 1.13, 2.18, 1.55, 0.93, cedar, 0x574447);
  m.box(cedar, counterX, 0.68, 2.26, 1.66, 0.64, 0.33);
  m.box(0x484343, counterX, 1.015, 2.27, 1.52, 0.055, 0.32);
  for (const x of [-1.34, -0.86, -0.38]) {
    m.oval(ivory, x, 1.065, 2.27, 0.36, 0.09, 0.17);
    m.oval(0xbd8448, x - 0.03, 1.105, 2.27, 0.14, 0.023, 0.083);
  }
  for (const x of [0.15, 0.5, 0.85]) m.box(vermilion, x, 1.59, 2.33, 0.324, 0.44, 0.065);
  m.box(cedar, -0.54, 2.19, 2.08, 0.15, 0.72, 0.13);
  m.box(jade, -0.54, 2.4, 2.1, 1.76, 0.82, 0.13);
  m.part(leaf, ivory, -0.54, 2.4, 2.175, 1.45, 0.89, 1).rotation.z = 0.14;
  for (const x of [-0.83, -0.55, -0.27])
    m.oval(0xba804b, x, 2.42 + (x + 0.54) * 0.14, 2.243, 0.075, 0.21, 0.027).rotation.z = -0.42;
}

function inn(m: Model) {
  shell(m, 2.25, 0xe9c892, indigo);
  for (const x of [-1.13, 1.36]) pane(m, x, 1.06, 2.18, 0.77, 1.12, indigo, yellow);
  m.box(indigo, 0, 2.28, -0.04, 3.89, 0.17, 4.77);
  // A recessed row of guest rooms opens onto a screened balcony.
  m.box(0xf6dfad, 0, 2.98, -0.3, 3.43, 1.39, 3.96);
  for (const x of [-1.13, 0, 1.13]) pane(m, x, 2.94, 1.69, 0.92, 1.02, indigo, yellow);
  for (let i = -6; i <= 6; i++) m.box(cedar, i * 0.263, 2.51, 2.12, 0.055, 0.43, 0.055);
  m.box(cedar, 0, 2.72, 2.12, 3.41, 0.078, 0.092);
  m.box(indigo, 0, 3.67, -0.3, 3.52, 0.11, 4.04);
  hipRoof(m, 0, 3.72, -0.27, 3.78, 4.15, 0.62, indigo);
  // Fukinagashi frame the lobby entrance on bamboo poles.
  for (const [x, color] of [
    [-0.23, jade],
    [1.21, vermilion],
  ] as const) {
    m.post(cedar, x, 1.01, 2.27, 0.052, 2.02);
    m.oval(color, x, 1.94, 2.31, 0.36, 0.36, 0.23);
    for (const i of [-1, 0, 1])
      m.box(i === 0 ? ivory : color, x + i * 0.09, 1.57, 2.33, 0.075, 0.48 - Math.abs(i) * 0.09, 0.04);
  }
}

// A shed roof with the high edge toward the street. The vertical face is a clerestory.
const sawtooth = new ExtrudeGeometry(new Shape().moveTo(-0.5, 0).lineTo(0.5, 1).lineTo(0.5, 0).closePath(), {
  depth: 1,
  bevelEnabled: false,
})
  .translate(0, 0, -0.5)
  .rotateY(-Math.PI / 2);
function kokeshiWorkshop(m: Model) {
  shell(m, 1.98, 0xc88854, cedar);
  for (const z of [-1.23, 1.12]) {
    m.part(sawtooth, 0x825b46, 0, 1.96, z, 3.83, 0.75, 2.35);
    m.box(0x7ea9ab, 0, 2.3, z + 1.176, 3.55, 0.47, 0.041);
    for (const x of [-1.45, -0.72, 0, 0.72, 1.45]) m.box(cedar, x, 2.3, z + 1.204, 0.061, 0.53, 0.042);
    m.box(0x47595b, 0, 2.365, z, 3.86, 0.086, 2.48).rotation.x = -Math.atan2(0.75, 2.35);
  }
  pane(m, -0.95, 1.05, 2.18, 1.14, 1.04, cedar, 0xffd59a);
  // Naruko doll with a turned body, black fringe and a painted chrysanthemum.
  const x = -1.08,
    z = 2.09;
  m.post(cedar, x, 2.67, z, 0.68, 0.13);
  m.post(maple, x, 3.05, z, 0.49, 0.74);
  for (const y of [2.76, 3.32]) m.post(vermilion, x, y, z, 0.51, 0.062);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    m.oval(
      vermilion,
      x + 0.088 * Math.sin(a),
      3.04 + 0.094 * Math.cos(a),
      z + 0.237,
      0.08,
      0.115,
      0.035,
    ).rotation.z = -a;
  }
  m.oval(maple, x, 3.62, z, 0.64, 0.59, 0.56);
  m.oval(0x392e32, x, 3.79, z - 0.022, 0.61, 0.32, 0.52);
  for (const s of sides) m.oval(0x392e32, x + s * 0.103, 3.62, z + 0.255, 0.085, 0.032, 0.045);
  m.oval(vermilion, x, 3.51, z + 0.251, 0.065, 0.029, 0.031);
}

const vault = new ExtrudeGeometry(
  new Shape().moveTo(-0.5, 0).absellipse(0, 0, 0.5, 1, Math.PI, 0, true, 0).closePath(),
  { depth: 1, bevelEnabled: false, curveSegments: 12 },
).translate(0, 0, -0.5);
function barbershop(m: Model) {
  shell(m, 1.98, 0xa5d2c4, 0x446c69);
  m.part(vault, 0x718f92, 0, 1.97, -0.03, 3.84, 0.95, 4.74);
  for (const z of [-2.32, -1.2, 0, 1.2, 2.28]) m.part(vault, silver, 0, 1.98, z, 3.86, 0.97, 0.082);
  m.part(vault, ivory, 0, 1.97, 2.327, 3.63, 0.84, 0.074);
  m.part(vault, glass, 0, 2.06, 2.371, 2.68, 0.49, 0.048);
  for (const x of [-0.82, 0, 0.82]) m.box(ivory, x, 2.25, 2.399, 0.065, 0.36, 0.032);
  pane(m, -1.06, 1.08, 2.18, 1.24, 1.23, ivory, 0x85acba);
  m.box(ivory, 0, 1.86, 2.22, 3.82, 0.12, 0.38);
  const x = 1.51,
    z = 2.18;
  m.post(silver, x, 1.11, z, 0.28, 2.12);
  for (const y of [0.3, 1.88]) m.post(silver, x, y, z, 0.47, 0.12);
  const bands = [vermilion, ivory, 0x35679b, ivory];
  for (let i = 0; i < 12; i++) m.post(bands[i % 4]!, x, 0.43 + i * 0.121, z, 0.42, 0.133).rotation.z = 0.22;
  m.oval(ivory, x, 2.17, z, 0.49, 0.48, 0.49);
}

const shopfronts = { shop: fishCakeShop, inn, smith: kokeshiWorkshop, barber: barbershop };

export function sendaiShopfront(house: House, depth: number) {
  const role = house.role;
  if (role !== 'shop' && role !== 'inn' && role !== 'smith' && role !== 'barber') return;
  const model = new Model();
  shopfronts[role](model);
  // City lots are four tiles wide, with the doorway on the third column.
  model.position.set(house.x - 0.5, 0, house.z - (depth - 1) / 2);
  model.scale.z = depth / 5;
  return model;
}
