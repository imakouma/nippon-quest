import { ExtrudeGeometry, Shape } from 'three';
import type { House } from './interior/plan';
import { roof as hipRoof } from './keijiTemples';
import { ivory, Model, sides, silver, slate } from './model';

const snow = 0xe2f0fa;
const cedar = 0x80442a;
const timber = 0x4d3027;
const maple = 0xeab46c;
const paper = 0xffde96;
const indigo = 0x314d76;
const red = 0xc4432b;

// Akita's four lots are 6 × 5, with the map door in column three and a trade sign to its left.
const door = -0.5;
function shell(m: Model, wall: number, frame: number) {
  m.box(wall, 0, 1, -0.1, 5.46, 2, 4.22);
  m.box(0x7e7066, 0, 0.13, -0.1, 5.53, 0.26, 4.31);
  m.box(frame, 0, 1.91, -0.1, 5.61, 0.18, 4.32);
  for (const s of sides) {
    m.box(frame, 2.69 * s, 1, 2.01, 0.15, 2, 0.14);
    for (const z of [-1.16, 0.59]) {
      m.box(frame, 2.75 * s, 1.08, z, 0.08, 0.94, 1.15);
      m.box(paper, 2.8 * s, 1.08, z, 0.04, 0.77, 0.96);
      m.box(frame, 2.82 * s, 1.08, z, 0.04, 0.81, 0.055);
    }
    m.box(cedar, door + s * 0.26, 0.92, 2.1, 0.49, 1.52, 0.07);
    m.box(paper, door + s * 0.26, 1.13, 2.15, 0.35, 0.82, 0.04);
    m.box(timber, door + s * 0.26, 1.14, 2.18, 0.36, 0.05, 0.04);
  }
  m.box(timber, door, 0.95, 2.04, 1.19, 1.72, 0.08).name = 'door';
  m.box(0xd2b695, door, 0.09, 2.21, 1.44, 0.18, 0.46);
  m.box(cedar, -1.84, 1.08, 2.12, 0.15, 1.86, 0.32);
}

function inn(m: Model) {
  shell(m, 0xf6d9af, timber);
  // A row of guest rooms set back behind a balustrade, under a snow-capped blue hip.
  m.box(timber, 0, 2.55, -0.28, 4.99, 1.26, 3.65);
  m.box(indigo, 0, 1.96, -0.01, 5.86, 0.16, 4.76);
  m.box(snow, 0, 2.06, -0.01, 5.72, 0.09, 4.61);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) {
    m.box(paper, x, 2.59, 1.57, 1.04, 0.8, 0.07);
    for (const s of sides) m.box(cedar, x + s * 0.184, 2.59, 1.62, 0.046, 0.82, 0.04);
    m.box(cedar, x, 2.77, 1.62, 1.04, 0.049, 0.04);
  }
  for (let i = -9; i <= 9; i++) m.box(timber, i * 0.253, 2.27, 1.99, 0.066, 0.39, 0.07);
  m.box(cedar, 0, 2.48, 1.99, 4.69, 0.082, 0.1);
  hipRoof(m, 0, 3.1, -0.25, 5.68, 4.32, 0.95, indigo);
  hipRoof(m, 0, 3.26, -0.25, 4.99, 3.85, 0.91, snow);
  m.box(timber, 1.54, 1.08, 2.03, 1.69, 1.06, 0.09);
  m.box(paper, 1.54, 1.08, 2.09, 1.53, 0.91, 0.05);
  for (let i = -2; i <= 2; i++) m.box(cedar, 1.54 + i * 0.27, 1.08, 2.13, 0.06, 0.95, 0.04);
  for (const s of sides) {
    m.box(indigo, door + s * 0.31, 1.57, 2.26, 0.58, 0.5, 0.05);
    const x = door + s * 0.81;
    m.post(timber, x, 1.53, 2.24, 0.2, 0.73);
    m.oval(0xff9a3d, x, 1.47, 2.24, 0.37, 0.51, 0.37);
  }
}

const gable = new ExtrudeGeometry(new Shape().moveTo(-0.5, 0).lineTo(0, 1).lineTo(0.5, 0).closePath(), {
  depth: 1,
  bevelEnabled: false,
}).translate(0, 0, -0.5);
function kiritanpo(m: Model) {
  shell(m, 0xd68c53, timber);
  m.part(gable, cedar, 0, 1.96, -0.1, 5.6, 1.28, 4.27);
  for (const s of sides) {
    const pitch = -s * Math.atan2(1.3, 2.87);
    m.box(red, s * 1.435, 2.6, -0.02, 3.15, 0.16, 4.82).rotation.z = pitch;
    m.box(snow, s * 1.35, 2.79, -0.09, 2.95, 0.18, 4.54).rotation.z = pitch;
  }
  m.box(cedar, 0, 3.4, -0.1, 0.17, 0.13, 4.64);
  for (let i = -2; i <= 2; i++) {
    m.box(red, door + i * 0.36, 1.56, 2.27, 0.33, 0.54, 0.08);
    m.box(paper, door + i * 0.36, 1.38, 2.32, 0.33, 0.049, 0.03);
  }
  // Repeat the skewers from the indoor hearth at the open counter.
  m.box(timber, 1.48, 1.02, 2.05, 2.04, 1.59, 0.11);
  m.box(cedar, 1.48, 0.49, 2.2, 1.96, 0.6, 0.5);
  m.box(slate, 1.48, 0.79, 2.21, 2.03, 0.14, 0.52);
  for (let i = -2; i <= 2; i++) {
    const x = 1.48 + i * 0.32;
    m.oval(0xff7634, x, 0.88, 2.26, 0.32, 0.14, 0.31);
    m.post(maple, x, 1.12, 2.24, 0.055, 0.55).rotation.z = -i * 0.11;
    m.oval(paper, x + i * 0.035, 1.45, 2.24, 0.22, 0.63, 0.21).rotation.z = -i * 0.11;
    for (const s of sides) m.oval(0xab5827, x + i * 0.035, 1.45 + s * 0.1, 2.33, 0.13, 0.055, 0.04);
  }
  m.box(0x7b4030, 1.73, 2.87, -0.92, 0.58, 1.64, 0.65);
  m.box(slate, 1.73, 3.65, -0.92, 0.78, 0.17, 0.82);
  m.box(snow, 1.73, 3.77, -0.92, 0.73, 0.1, 0.79);
}

function wappa(m: Model, x: number, y: number, z: number, w: number, d: number) {
  m.post(maple, x, y, z, w, 0.36 * w).scale.z = d;
  m.post(cedar, x, y + 0.07 * w, z, 1.03 * w, 0.05 * w).scale.z = d * 1.03;
  m.post(0xf3c88b, x, y + 0.16 * w, z, w * 1.04, 0.13 * w).scale.z = d * 1.04;
  for (const s of sides)
    m.box(timber, x + 0.22 * w, y + s * 0.052 * w, z + 0.457 * d, 0.035 * w, 0.052 * w, 0.044 * d);
}

function workshop(m: Model) {
  shell(m, 0xb97241, timber);
  m.box(slate, 0, 2.02, -0.03, 5.88, 0.21, 4.79);
  m.box(snow, 0, 2.16, -0.03, 5.71, 0.1, 4.61);
  // An oval cedar loft echoes the bentwood lunchboxes on the display shelves.
  wappa(m, 0, 2.94, -0.21, 4.47, 3.31);
  for (const s of sides) m.oval(snow, s * 0.68, 3.94, -0.18, 2.04, 0.18, 1.74);
  m.box(timber, 1.46, 1.04, 2.06, 2.03, 1.63, 0.12);
  for (const y of [0.43, 1.11]) {
    m.box(cedar, 1.46, y, 2.22, 2.13, 0.11, 0.49);
    for (const x of [0.97, 1.95]) wappa(m, x, y + 0.21, 2.25, 0.79, 0.39);
  }
  for (const s of sides) m.box(0x6b7337, door + s * 0.31, 1.59, 2.26, 0.57, 0.43, 0.05);
}

function barber(m: Model) {
  const teal = 0x286f74;
  shell(m, 0x97c7be, teal);
  m.box(teal, 0, 2.06, -0.04, 5.87, 0.23, 4.76);
  m.box(snow, 0, 2.23, -0.04, 5.78, 0.15, 4.61);
  // A striped pole above the eaves stays visible when the owner stands by the arched windows.
  for (const x of [0.97, 1.99]) {
    m.oval(ivory, x, 1.37, 2.09, 1, 1.04, 0.11);
    m.box(ivory, x, 0.91, 2.09, 1, 0.93, 0.11);
    m.oval(0x5594aa, x, 1.37, 2.16, 0.79, 0.83, 0.06);
    m.box(0x5594aa, x, 0.95, 2.16, 0.79, 0.85, 0.06);
    m.box(ivory, x, 1.33, 2.21, 0.8, 0.055, 0.04);
  }
  m.box(teal, 0, 2.53, 1.94, 3.56, 0.63, 0.26);
  m.box(ivory, 0, 2.86, 1.94, 3.75, 0.13, 0.33);
  const bands = [red, ivory, indigo, ivory];
  for (let i = 0; i < 12; i++) m.post(bands[i % 4]!, 0, 2.59 + i * 0.13, 1.82, 0.61, 0.14).rotation.z = 0.26;
  for (const y of [2.51, 4.11]) m.post(silver, 0, y, 1.82, 0.73, 0.18);
  m.oval(ivory, 0, 4.38, 1.82, 0.56, 0.57, 0.56);
}

const storefronts: Partial<Record<House['role'], (m: Model) => void>> = {
  inn,
  shop: kiritanpo,
  smith: workshop,
  barber,
};
export function akitaShopfront(house: House) {
  const build = storefronts[house.role];
  if (!build) return;
  const model = new Model();
  model.position.set(house.x + 0.5, 0, house.z - 2);
  build(model);
  return model;
}
