import { ExtrudeGeometry, Shape } from 'three';
import type { House } from './interior/plan';
import { roof as hipRoof } from './keijiTemples';
import { glass, ivory, Model, sides, silver, slate } from './model';

const cedar = 0x914f2b;
const timber = 0x4d2c21;
const maple = 0xe4a757;
const paper = 0xffda8d;
const indigo = 0x284675;
const scarlet = 0xcc262b;
const teal = 0x10757b;

// The four 6 × 5 lots share an off-centre entrance, a sign on the left and a display on the right.
const door = -0.5;
function shell(m: Model, wall: number, frame: number) {
  m.box(wall, 0, 1, -0.1, 5.44, 2, 4.22);
  m.box(slate, 0, 0.13, -0.1, 5.52, 0.26, 4.28);
  m.box(frame, 0, 1.93, -0.1, 5.61, 0.17, 4.36);
  m.box(frame, -1.84, 1, 2.11, 0.15, 1.85, 0.3);
  m.box(frame, door, 0.96, 2.05, 1.26, 1.76, 0.09).name = 'door';
  m.box(0xd1ac85, door, 0.08, 2.21, 1.46, 0.16, 0.46);
  for (const s of sides) {
    m.box(frame, 2.69 * s, 1, 2.02, 0.16, 2, 0.14);
    for (const z of [-1.12, 0.65]) {
      m.box(frame, 2.74 * s, 1.07, z, 0.1, 1.05, 1.18);
      m.box(paper, 2.8 * s, 1.07, z, 0.04, 0.83, 0.97);
      m.box(frame, 2.83 * s, 1.07, z, 0.04, 0.86, 0.06);
    }
    const x = door + s * 0.28;
    m.box(wall, x, 0.95, 2.11, 0.51, 1.53, 0.06);
    m.box(paper, x, 1.1, 2.15, 0.4, 0.89, 0.05);
    m.box(frame, x, 1.11, 2.18, 0.42, 0.06, 0.04);
  }
}

function inn(m: Model) {
  shell(m, 0xf7d3a1, timber);
  // Deep blue, two-tier eaves over a row of paper screens and a wooden gallery.
  hipRoof(m, 0, 1.96, -0.02, 5.84, 4.77, 0.63, indigo);
  m.box(timber, 0, 2.81, -0.28, 4.85, 1.31, 3.59);
  for (const x of [-1.74, -0.58, 0.58, 1.74]) {
    m.box(paper, x, 2.82, 1.54, 1.01, 0.97, 0.07);
    m.box(cedar, x, 2.92, 1.59, 1.03, 0.06, 0.04);
    for (const s of sides) m.box(cedar, x + s * 0.18, 2.82, 1.59, 0.05, 0.99, 0.04);
  }
  m.box(cedar, 0, 2.22, 1.78, 4.89, 0.12, 0.63);
  for (let i = -9; i <= 9; i++) m.box(timber, i * 0.26, 2.46, 2, 0.07, 0.47, 0.08);
  m.box(cedar, 0, 2.7, 2, 4.9, 0.09, 0.13);
  hipRoof(m, 0, 3.42, -0.21, 5.59, 4.35, 1.01, indigo);
  m.box(timber, 1.5, 1.07, 2.04, 1.81, 1.12, 0.09);
  m.box(paper, 1.5, 1.07, 2.1, 1.61, 0.95, 0.06);
  for (let i = -2; i <= 2; i++) m.box(cedar, 1.5 + i * 0.27, 1.07, 2.14, 0.06, 0.99, 0.04);
  for (const s of sides) {
    m.box(indigo, door + s * 0.32, 1.57, 2.24, 0.59, 0.53, 0.05);
    const x = door + s * 0.81;
    m.post(timber, x, 1.51, 2.23, 0.19, 0.74);
    m.oval(0xff933e, x, 1.5, 2.23, 0.36, 0.55, 0.36);
  }
}

function fruitShop(m: Model) {
  shell(m, 0xffc375, cedar);
  m.box(cedar, 0, 2.22, -0.2, 5.49, 0.49, 4.05);
  m.box(scarlet, 0, 2.47, -0.56, 5.81, 0.2, 3.69);
  // A striped canvas canopy and a pair of cherries above the fruit crates.
  for (let i = -5; i <= 5; i++) {
    const cloth = i % 2 ? scarlet : ivory;
    m.box(cloth, i * 0.53, 2.23, 1.79, 0.53, 0.1, 1.24).rotation.x = 0.49;
    m.oval(cloth, i * 0.53, 1.92, 2.33, 0.53, 0.33, 0.1);
  }
  for (const s of sides) {
    const x = s * 0.45;
    m.beam(0x64722e, [x, 2.98, 1.15], [0, 3.92, 1.04], 0.08);
    m.oval(scarlet, x, 2.92, 1.15, 0.95, 0.86, 0.89);
    m.oval(0xffb3a2, x - 0.17, 3.15, 1.47, 0.18, 0.15, 0.14);
    const bin = 1.46 + s * 0.52;
    m.box(maple, bin, 0.66, 2.19, 0.97, 0.66, 0.49);
    for (const y of [0.42, 0.89]) m.box(cedar, bin, y, 2.45, 0.97, 0.07, 0.05);
    for (let i = -1; i <= 1; i++) {
      m.oval(s < 0 ? scarlet : 0xa4bf2c, bin + i * 0.3, 1.08, 2.24, 0.31, 0.34, 0.32);
      m.post(timber, bin + i * 0.3, 1.26, 2.24, 0.04, 0.13);
    }
  }
  m.oval(0x489537, 0.41, 3.83, 1.07, 1.02, 0.27, 0.56).rotation.z = -0.24;
}

function extrusion(profile: Shape) {
  return new ExtrudeGeometry(profile.closePath(), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}

const piece = extrusion(
  new Shape().moveTo(-0.5, 0).lineTo(-0.36, 0.82).lineTo(0, 1).lineTo(0.36, 0.82).lineTo(0.5, 0),
);

function workshop(m: Model) {
  shell(m, 0xc47b3a, timber);
  // Repeat the pentagon of a Tendo shogi piece in the gable, king and small wooden pieces.
  m.part(piece, timber, 0, 1.98, -0.02, 5.85, 1.77, 4.79);
  m.part(piece, maple, 0, 2.05, 1.95, 5.42, 1.5, 0.88);
  m.part(piece, cedar, 0, 2.07, 2.4, 1.56, 1.66, 0.09);
  m.part(piece, paper, 0, 2.14, 2.45, 1.4, 1.49, 0.055);
  for (const y of [2.41, 2.78, 3.13]) m.box(timber, 0, y, 2.484, y < 2.5 ? 0.89 : 0.72, 0.097, 0.02);
  m.box(timber, 0, 2.77, 2.484, 0.11, 0.74, 0.02);
  m.box(timber, 1.47, 1.04, 2.05, 2.01, 1.61, 0.13);
  for (const y of [0.4, 1.1]) {
    m.box(cedar, 1.47, y, 2.2, 2.13, 0.11, 0.51);
    for (const x of [0.85, 1.47, 2.09]) {
      m.part(piece, maple, x, y + 0.05, 2.21, 0.46, 0.55, 0.25);
      m.box(timber, x, y + 0.31, 2.35, 0.15, 0.15, 0.04).rotation.z = Math.PI / 4;
    }
  }
}

const arch = extrusion(new Shape().moveTo(-0.5, 0).quadraticCurveTo(0, 2, 0.5, 0));

function barber(m: Model) {
  shell(m, 0xa1d6c3, teal);
  m.part(arch, teal, 0, 2, -0.03, 5.85, 1.15, 4.78);
  m.part(arch, ivory, 0, 2.02, 2.36, 5.41, 0.99, 0.08);
  m.box(ivory, 0, 2, 2.28, 5.84, 0.13, 0.28);
  for (const x of [0.95, 1.98]) {
    m.box(ivory, x, 1.07, 2.06, 1.01, 1.46, 0.12);
    m.box(glass, x, 1.08, 2.13, 0.84, 1.24, 0.06);
    m.box(ivory, x, 1.36, 2.18, 0.87, 0.06, 0.04);
  }
  // Raised tricolour pole and a round clock against the curved shop front.
  m.oval(teal, 0, 2.51, 2.4, 0.86, 0.86, 0.11);
  m.oval(ivory, 0, 2.51, 2.45, 0.69, 0.69, 0.05);
  m.beam(glass, [0, 2.51, 2.48], [0, 2.77, 2.48], 0.04, 0.02);
  m.beam(glass, [0, 2.51, 2.48], [0.16, 2.42, 2.48], 0.04, 0.02);
  const bands = [scarlet, ivory, indigo, ivory];
  for (let i = 0; i < 12; i++)
    m.post(bands[i % 4]!, 2.15, 2.76 + i * 0.13, 1.95, 0.55, 0.14).rotation.z = 0.28;
  for (const y of [2.66, 4.29]) m.post(silver, 2.15, y, 1.95, 0.68, 0.18);
  m.oval(ivory, 2.15, 4.54, 1.95, 0.49, 0.5, 0.49);
}

const storefronts: Partial<Record<House['role'], (m: Model) => void>> = {
  inn,
  shop: fruitShop,
  smith: workshop,
  barber,
};

export function yamagataShopfront(house: House) {
  const build = storefronts[house.role];
  if (!build) return;
  const model = new Model();
  model.position.set(house.x + 0.5, 0, house.z - 2);
  build(model);
  return model;
}
