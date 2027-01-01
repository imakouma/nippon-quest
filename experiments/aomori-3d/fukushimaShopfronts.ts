import type { House } from './interior/plan';
import { ivory, Model, sides, slate } from './model';
import { yamagataShopfront } from './yamagataShopfronts';

const cedar = 0x814329;
const beam = 0x4e2c22;
const pine = 0xffc879;
const rose = 0xdd4e68;
const leaf = 0x428641;
const lacquer = 0xd82623;
const ink = 0x271e28;

// The door is the third cell of the six-cell frontage. Recess the display so the
// counter, hanging sign and raised threshold all end before the shopkeeper's tile.
function stall(m: Model, plaster: number, frame: number) {
  m.box(plaster, 0, 1, -0.21, 5.46, 2, 4.02);
  m.box(slate, 0, 0.14, -0.16, 5.52, 0.28, 4.16);
  m.box(frame, 0, 1.97, -0.11, 5.62, 0.22, 4.41);
  for (const x of [-2.67, -1.84, 0.23, 2.67]) m.box(frame, x, 1.04, 2.01, 0.16, 1.97, 0.48);
  m.box(beam, -0.5, 0.96, 2.02, 1.28, 1.78, 0.12).name = 'door';
  m.box(0xe4ba87, -0.5, 0.09, 2.2, 1.46, 0.18, 0.48);
  for (const side of sides) {
    m.box(pine, -0.5 + side * 0.28, 1, 2.11, 0.47, 1.45, 0.08);
    m.box(frame, -0.5 + side * 0.28, 0.73, 2.17, 0.48, 0.08, 0.05);
    for (const z of [-1.16, 0.65]) {
      m.box(frame, side * 2.74, 1.06, z, 0.11, 1.02, 1.18);
      m.box(pine, side * 2.81, 1.06, z, 0.05, 0.79, 0.96);
      m.box(frame, side * 2.85, 1.06, z, 0.05, 0.8, 0.06);
    }
  }
  m.box(beam, 1.46, 1.02, 1.85, 2.21, 1.6, 0.14);
  m.box(cedar, 1.46, 0.52, 2.1, 2.14, 0.57, 0.64);
  m.box(pine, 1.46, 0.82, 2.1, 2.23, 0.09, 0.76);
}

function peachShop(m: Model) {
  stall(m, 0xffe2a3, cedar);
  // Pink scalloped canvas across the whole market, with a peach above the eaves.
  m.box(leaf, 0, 2.23, -0.24, 5.8, 0.35, 4.27);
  for (let i = -5; i <= 5; i++) {
    const cloth = i % 2 ? rose : ivory;
    m.box(cloth, i * 0.53, 2.26, 1.53, 0.53, 0.09, 1.78).rotation.x = 0.3;
    m.oval(cloth, i * 0.53, 1.98, 2.36, 0.53, 0.37, 0.13);
  }
  for (const side of sides) {
    const pink = side < 0 ? 0xff9c89 : 0xfa757d;
    m.oval(pink, side * 0.32, 3.14, 0.38, 1.49, 1.68, 1.65).rotation.z = -side * 0.22;
    m.oval(leaf, side * 0.6, 4.01, 0.29, 1.33, 0.32, 0.68).rotation.z = side * 0.39;
    const x = 1.46 + side * 0.55;
    m.box(cedar, x, 0.95, 2.16, 1.02, 0.21, 0.59);
    m.box(pine, x, 1.02, 2.45, 1.03, 0.07, 0.05);
    for (let i = -1; i <= 1; i++) {
      const dx = x + i * 0.32;
      m.oval(pink, dx, 1.13, 2.21, 0.34, 0.33, 0.35);
      m.oval(leaf, dx + 0.08, 1.29, 2.21, 0.23, 0.07, 0.11).rotation.z = 0.38;
    }
  }
  m.oval(0xffebc6, -0.58, 3.57, 1.04, 0.35, 0.19, 0.17).rotation.z = 0.31;
  m.post(cedar, 0, 3.97, 0.28, 0.16, 0.53).rotation.z = -0.2;
}

function workshop(m: Model) {
  stall(m, ivory, beam);
  // A tiled shed roof with a dark ridge, and a lacquered ox on the raised front ledge.
  for (const side of sides) {
    m.box(slate, 0, 2.56, side * 1.16, 5.86, 0.19, 2.55).rotation.x = side * 0.4;
    m.box(lacquer, -0.5 + side * 0.31, 1.57, 2.25, 0.58, 0.54, 0.065);
    m.box(ivory, -0.5 + side * 0.31, 1.39, 2.29, 0.58, 0.055, 0.04);
  }
  m.box(ink, 0, 3.12, 0, 5.93, 0.19, 0.24);
  m.box(beam, 0, 2.59, 1.54, 3.5, 0.96, 1.46);
  m.box(pine, 0, 3.07, 1.54, 3.63, 0.14, 1.59);
  for (const x of [-0.22, 1.03]) {
    m.box(lacquer, x, 3.36, 1.48, 0.32, 0.45, 0.62);
    m.box(ink, x, 3.21, 1.48, 0.34, 0.14, 0.63);
  }
  m.oval(lacquer, 0.37, 3.83, 1.47, 2.1, 1.1, 1.13);
  m.oval(ink, 0.42, 4.24, 1.44, 0.83, 0.37, 1.04);
  m.oval(ivory, 0.39, 3.87, 2.02, 0.61, 0.61, 0.09);
  m.oval(ink, 0.39, 3.87, 2.07, 0.38, 0.38, 0.07);
  m.oval(lacquer, -0.88, 3.99, 1.63, 1.17, 1.13, 1.12);
  m.oval(ink, -0.88, 3.84, 2.15, 0.89, 0.46, 0.43);
  for (const side of sides) {
    m.oval(ink, -0.88 + side * 0.59, 4.23, 1.64, 0.45, 0.24, 0.34).rotation.z = side * 0.41;
    m.oval(ivory, -0.88 + side * 0.34, 4.5, 1.64, 0.19, 0.42, 0.21).rotation.z = -side * 0.33;
    m.oval(ivory, -0.88 + side * 0.27, 4.18, 2.09, 0.29, 0.3, 0.13);
    m.oval(ink, -0.88 + side * 0.27, 4.18, 2.15, 0.17, 0.19, 0.08);
    m.oval(ivory, -0.88 + side * 0.19, 3.88, 2.36, 0.11, 0.09, 0.04);
    m.oval(ivory, 0.39 + side * 0.54, 3.89, 1.95, 0.14, 0.14, 0.09);
  }
  for (const x of [0.83, 1.46, 2.09]) {
    m.post(lacquer, x, 1.06, 2.17, 0.43, 0.4);
    m.post(ink, x, 1.25, 2.17, 0.46, 0.09);
    m.post(pine, x, 1.33, 2.17, 0.12, 0.1);
  }
}

export function fukushimaShopfront(house: House) {
  // The inn and barber share the neighbouring town's gallery and striped pole.
  if (house.role === 'inn' || house.role === 'barber') return yamagataShopfront(house);
  if (house.role !== 'shop' && house.role !== 'smith') return;
  const model = new Model();
  model.position.set(house.x + 0.5, 0, house.z - 2);
  if (house.role === 'shop') peachShop(model);
  else workshop(model);
  return model;
}
