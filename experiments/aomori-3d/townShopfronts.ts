import { ExtrudeGeometry, Shape } from 'three';
import { roomLayout, type House } from './interior/plan';
import { roof } from './keijiTemples';
import { glass, ivory, Model, sides, silver, slate } from './model';

const cedar = 0x74432e;
const honey = 0xe19c54;
const lamp = 0xffdd8c;
const red = 0xc4402c;
const jade = 0x317e79;
const brick = 0xad4934;
const ice = 0x9ad7e6;
const gable = new ExtrudeGeometry(new Shape().moveTo(-0.5, 0).lineTo(0, 1).lineTo(0.5, 0).closePath(), {
  depth: 1,
  bevelEnabled: false,
});
const arch = new ExtrudeGeometry(
  new Shape().moveTo(-0.5, 0).absellipse(0, 0, 0.5, 1, Math.PI, 0, true, 0).closePath(),
  { depth: 1, bevelEnabled: false, curveSegments: 12 },
);

type Lot = { w: number; d: number; door: number; trim: number; house: House };

function windowPane(m: Model, x: number, y: number, z: number, w: number, h: number, paint: number) {
  m.box(glass, x, y, z, w, h, 0.09);
  m.box(paint, x, y, z + 0.053, w - 0.1, h - 0.1, 0.036);
  m.box(ivory, x, y, z + 0.076, 0.045, h, 0.035);
  m.box(ivory, x, y - h / 2, z + 0.042, w + 0.09, 0.07, 0.164);
}

function base(m: Model, { w, d, door, trim }: Lot, wall: number) {
  const middle = (1 - d) / 2 - 0.22;
  m.box(wall, 0, 1.05, middle, w - 0.38, 2.1, d - 0.92);
  m.box(trim, 0, 0.15, middle, w - 0.32, 0.3, d - 0.86);
  for (const s of sides) {
    m.box(trim, s * (w / 2 - 0.2), 1.06, -0.15, 0.15, 2.12, 0.16);
    for (let z = 1; z < d - 1; z++) {
      m.box(trim, s * (w / 2 - 0.19), 1.16, -z, 0.08, 0.84, 0.75);
      m.box(ice, s * (w / 2 - 0.14), 1.16, -z, 0.04, 0.66, 0.57);
    }
  }
  m.box(cedar, door, 0.9, -0.122, 0.97, 1.8, 0.13).name = 'door';
  m.box(0xa45e38, door, 0.83, -0.04, 0.8, 1.55, 0.055);
  windowPane(m, door, 1.1, -0.01, 0.68, 0.77, lamp);
  m.box(lamp, door + 0.29, 0.63, 0.02, 0.048, 0.17, 0.063);
  m.box(0xd1b898, door, 0.055, 0.12, 1.14, 0.11, 0.48);
  // The long side of the doorway faces left in a city and right in a village.
  if (w === 6) windowPane(m, -1.86, 0.92, -0.12, 1.37, 0.89, lamp);
}

function inn(m: Model, lot: Lot) {
  const { w, d, trim, door, house } = lot;
  const sapporo = house.town === 'hokkaido';
  const wall = sapporo ? brick : w === 4 ? 0xdbc4ac : 0xf9deb1;
  base(m, lot, wall);
  const z = (1 - d) / 2;
  windowPane(m, -door * 1.96, 0.93, -0.12, 1.19, 0.93, lamp);
  m.box(trim, 0, 2.03, z - 0.04, w - 0.14, 0.18, d - 0.22);
  m.box(wall, 0, 2.65, z - 0.24, w - 0.67, 1.16, d - 1.22);
  for (let i = 1; i < w; i++) windowPane(m, i - w / 2, 2.68, -0.31, 0.71, 0.87, lamp);
  roof(m, 0, 3.23, z - 0.18, w - 0.25, d - 0.5, 0.82, trim);
  for (const s of sides) m.post(ivory, door + s * 0.69, 0.99, 0.21, 0.133, 1.98);
  m.box(trim, door, 1.94, 0.07, 1.69, 0.14, 0.72);
  if (sapporo) {
    // Red brick hotel with a street-facing clock tower.
    for (const s of sides)
      for (let i = 0; i < 7; i++)
        m.box(i % 2 ? 0xe7bc8d : ivory, s * 1.68, 0.36 + i * 0.25, -0.096, i % 2 ? 0.26 : 0.41, 0.18, 0.16);
    m.box(brick, 0, 3.61, -0.51, 1.26, 1.14, 1.29);
    m.box(ivory, 0, 4.15, -0.51, 1.37, 0.12, 1.36);
    roof(m, 0, 4.2, -0.51, 1.43, 1.46, 0.47, 0x276d6c);
    m.oval(glass, 0, 3.57, 0.16, 1.04, 1.04, 0.14);
    m.oval(ivory, 0, 3.57, 0.221, 0.9, 0.9, 0.079);
    m.beam(glass, [0, 3.57, 0.28], [-0.19, 3.72, 0.28], 0.06);
    m.beam(glass, [0, 3.57, 0.28], [0.14, 3.88, 0.28], 0.06);
  } else {
    for (let i = 1; i < w * 4; i++) m.box(cedar, i / 4 - w / 2, 2.29, 0.23, 0.052, 0.41, 0.056);
    m.box(cedar, 0, 2.49, 0.23, w - 0.33, 0.083, 0.093);
  }
}

function fish(m: Model, x: number, y: number, z: number) {
  m.oval(0x437ba1, x, y, z, 1.28, 0.41, 0.22);
  m.oval(silver, x, y - 0.066, z + 0.043, 1.19, 0.26, 0.21);
  for (const s of sides) m.oval(glass, x + 0.62, y + s * 0.096, z, 0.34, 0.16, 0.11).rotation.z = s * 0.6;
  m.oval(0x232234, x - 0.43, y + 0.052, z + 0.114, 0.093, 0.093, 0.071);
}

function market(m: Model, lot: Lot) {
  const { w, d, door, trim, house } = lot;
  const x = -door * 1.93;
  const sapporo = house.town === 'hokkaido';
  const dining = roomLayout(house).some(({ kind }) => kind === 'table');
  base(m, lot, ivory);
  windowPane(m, x, 1.07, -0.13, 1.41, 1.28, glass);
  const z = (1 - d) / 2;
  roof(m, 0, 2.07, z - 0.35, w - 0.25, d - 0.94, 0.68, trim);
  // Projecting canvas scallops over an open counter.
  for (let i = 1; i < w * 3; i++) {
    const tint = i % 2 ? (dining ? 0xa82e36 : red) : ivory;
    const a = i / 3 - w / 2;
    m.box(tint, a, 2.2, -0.1, 0.337, 0.102, 1.09).rotation.x = 0.36;
    m.oval(tint, a, 2.008, 0.387, 0.34, 0.29, 0.11);
  }
  m.box(cedar, x, 0.434, 0.108, 1.51, 0.79, 0.533);
  m.box(sapporo ? ice : honey, x, 0.856, 0.112, 1.6, 0.114, 0.601);
  if (sapporo) {
    fish(m, x, 1.12, 0.16);
    // Crab and raised pincers on the ridge above the market.
    m.box(cedar, 0, 2.51, -0.78, 1.74, 0.16, 0.7);
    m.oval(red, 0, 2.84, -0.77, 1.1, 0.72, 0.73);
    for (const s of sides) {
      m.oval(glass, s * 0.196, 3.081, -0.49, 0.105, 0.116, 0.09);
      m.beam(red, [s * 0.39, 2.73, -0.71], [s * 0.82, 3, -0.71], 0.137);
      for (const t of sides)
        m.oval(0xee5130, s * 0.82 + t * 0.118, 3.158, -0.71, 0.224, 0.429, 0.268).rotation.z = -t * 0.36;
      for (let i = 0; i < 3; i++)
        m.beam(red, [s * 0.34, 2.85, -0.84], [s * (0.57 + i * 0.13), 2.56, -0.54 - i * 0.18], 0.08);
    }
  } else if (dining) {
    for (const s of sides) {
      m.post(red, x + s * 0.338, 1.04, 0.13, 0.48, 0.26);
      m.oval(lamp, x + s * 0.338, 1.196, 0.13, 0.45, 0.12, 0.42);
    }
    for (const i of [-1, 0, 1]) m.box(trim, door + i * 0.335, 1.66, 0.211, 0.303, 0.487, 0.043);
  } else {
    for (const i of [-1, 0, 1]) {
      m.box(honey, x + i * 0.51, 1.056, 0.12, 0.462, 0.275, 0.491);
      m.oval([0xf5be2f, 0x85ae45, red][i + 1]!, x + i * 0.51, 1.246, 0.12, 0.37, 0.363, 0.36);
    }
  }
}

function workshop(m: Model, lot: Lot) {
  const { house, w, d, door, trim } = lot;
  const forge = roomLayout(house).some(({ kind }) => kind === 'forge');
  base(m, lot, forge ? brick : 0xd39c61);
  const span = (w - 0.21) / 2;
  const rise = 1.22;
  const z = (1 - d) / 2;
  m.part(gable, honey, 0, 2.074, -d + 0.695, w - 0.31, rise, d - 0.7);
  m.box(cedar, 0, 2.089, 0.024, w - 0.2, 0.18, 0.218);
  for (const s of sides) {
    const slope = -s * Math.atan2(rise, span);
    m.box(
      forge ? slate : trim,
      (s * span) / 2,
      2.74,
      z,
      Math.hypot(rise, span) + 0.054,
      0.15,
      d - 0.18,
    ).rotation.z = slope;
    m.beam(cedar, [0, 3.32, 0.147], [s * span, 2.115, 0.147], 0.157);
    m.beam(cedar, [0, 2.1, 0.113], [s * span * 0.51, 2.72, 0.113], 0.11);
    m.box(cedar, door + s * 0.592, 1.02, 0, 0.144, 2.04, 0.173);
  }
  m.box(cedar, 0, 2.65, 0.073, 0.144, 1.234, 0.195);
  m.box(cedar, 0, 3.4, z, 0.18, 0.12, d - 0.113);
  const x = -door * 2.01;
  windowPane(m, x, 0.96, -0.13, 1.29, 1.05, lamp);
  m.box(cedar, x, 0.57, 0.099, 1.41, 0.129, 0.59);
  if (house.town === 'hokkaido') {
    // Carved bear and salmon above the timber workshop entrance.
    m.box(cedar, 0, 2.07, 0.253, 1.47, 0.12, 0.389);
    m.oval(0x64371e, 0, 2.72, 0.179, 1.11, 1.06, 0.43);
    for (const s of sides) {
      m.oval(cedar, s * 0.375, 2.978, 0.26, 0.286, 0.27, 0.272);
      m.oval(0x241819, s * 0.224, 2.82, 0.382, 0.105, 0.102, 0.059);
    }
    m.oval(honey, 0, 2.602, 0.372, 0.579, 0.341, 0.117);
    m.oval(0x241819, 0, 2.69, 0.429, 0.202, 0.119, 0.093);
    fish(m, 0, 2.369, 0.32);
  } else {
    m.box(brick, -1.04, 3.11, -d + 1.339, 0.471, 1.466, 0.515);
    m.box(trim, -1.04, 3.8, -d + 1.339, 0.599, 0.145, 0.626);
    for (const i of [-1, 0, 1]) {
      m.box(honey, x + i * 0.33, 0.88, 0.133, 0.076, 0.53, 0.081).rotation.z = -0.25;
      m.box(forge ? silver : cedar, x + i * 0.33 + 0.07, 1.12, 0.133, 0.284, 0.15, 0.165).rotation.z = -0.25;
    }
  }
}

function barber(m: Model, lot: Lot) {
  const { w, d, door } = lot;
  base(m, lot, 0x8bc8bc);
  m.part(arch, jade, 0, 2.035, -d + 0.598, w - 0.21, 0.936, d - 0.48);
  for (let i = 1; i < d; i++) m.part(arch, silver, 0, 2.043, -i, w - 0.176, 0.961, 0.087);
  m.part(arch, ivory, 0, 2.035, 0.114, w - 0.187, 0.923, 0.063);
  m.part(arch, glass, 0, 2.054, 0.173, w - 0.777, 0.732, 0.07);
  for (let i = 1; i < w; i++) m.box(ivory, i - w / 2, 2.356, 0.258, 0.055, 0.603, 0.038);
  m.box(ivory, 0, 2, 0.036, w - 0.115, 0.161, 0.617);
  windowPane(m, -door * 1.81, 0.911, -0.11, 1.48, 1.094, ice);
  const x = w / 2 - 0.491;
  m.post(silver, x, 1.16, 0.135, 0.229, 2.28);
  const bands = [red, ivory, 0x2968ad, ivory];
  for (let i = 0; i < 12; i++)
    m.post(bands[i % 4]!, x, 0.376 + i * 0.141, 0.135, 0.491, 0.155).rotation.z = 0.249;
  for (const y of [0.245, 2.032]) m.post(glass, x, y, 0.135, 0.562, 0.174);
  m.oval(ivory, x, 2.36, 0.135, 0.55, 0.55, 0.55);
}

const makers = { shop: market, inn, smith: workshop, barber };

// The front row is at local z = 0. Both lot types have their door on the third tile.
export function townShopfront(house: House, cityDepth: number | undefined, trim: number) {
  const { role } = house;
  if (role !== 'shop' && role !== 'smith' && role !== 'inn' && role !== 'barber') return;
  const w = cityDepth ? 4 : 6;
  const door = 2.5 - w / 2;
  const model = new Model();
  model.position.set(house.x - door, 0, house.z);
  makers[role](model, { w, d: cityDepth ?? 5, door, trim, house });
  return model;
}
