import { CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, Shape } from 'three';
import { Model, ivory, sides, slate } from './model';
import { roof } from './keijiTemples';

const wood = 0x864c2f,
  dark = 0x352826,
  red = 0xcc3d23,
  gold = 0xf1ab30;
const taper = new CylinderGeometry(0.409, 0.5, 1, 4).rotateY(Math.PI / 4);
const crag = new DodecahedronGeometry(0.5);
const gable = new Shape();
gable.moveTo(-0.5, 0);
gable.lineTo(0, 1);
gable.lineTo(0.5, 0);
gable.closePath();
const end = new ExtrudeGeometry(gable, { depth: 0.1, bevelEnabled: false }).translate(0, 0, -0.05);

export function blackKeep(kind: 'matsue' | 'okayama' | 'hiroshima' | 'iwakuni') {
  const m = new Model();
  const crow = kind === 'okayama',
    white = kind === 'iwakuni';
  const count = crow ? 3 : kind === 'hiroshima' ? 5 : 4;
  const timber = crow ? 0x292834 : white ? ivory : kind === 'matsue' ? 0x382d29 : 0x78422c;
  const tiles = crow ? 0x354353 : 0x485760;
  m.part(taper, 0x837d74, 0, 0.46, 0, 5.83, 0.92, 4.86);
  for (let i = 0; i < 3; i++) {
    const w = 4.02 - 0.23 * i;
    for (let j = -3; j <= 3; j++)
      m.box(
        (i + j) % 2 ? 0xaa9d8c : 0x8d867b,
        ((j + 0.16 * (i % 2)) * w) / 7,
        0.16 + 0.29 * i,
        w * 0.417,
        w / 7 - 0.029,
        0.26,
        0.137,
      ).rotation.x = -0.19;
  }
  for (let i = 0; i < count; i++) {
    const last = i === count - 1;
    const h = crow ? 1.13 : 0.8,
      y = 0.91 + i * (h + 0.18);
    const w = 3.18 - (crow ? 0.76 : 0.441) * i + (white && last ? 0.51 : 0),
      d = w * 0.724;
    const x = crow ? 0.183 * i : 0;
    m.box(timber, x, y + h / 2, 0, w, h, d);
    if (!crow) m.box(ivory, x, y + h * 0.788, 0, w + 0.03, h * 0.425, d + 0.04);
    for (const s of sides) {
      for (let j = -2; j <= 2; j++) {
        const xx = x + w * j * 0.169,
          zz = s * (d / 2 + 0.044);
        m.box(last ? 0xffda84 : 0x151c25, xx, y + h * 0.63, zz, w * 0.087, h * 0.369, 0.055);
        m.box(timber, xx, y + h * 0.63, zz + s * 0.031, 0.04, h * 0.38, 0.025);
      }
      for (let j = -1; j <= 1; j++)
        m.box(dark, x + s * (w / 2 + 0.031), y + 0.646 * h, j * d * 0.28, 0.06, h * 0.362, d * 0.127);
      if (!last && i % 2 === 0) {
        const z = s * (d * 0.5 + 0.138);
        m.part(end, white ? ivory : timber, x, y + h - 0.14, z, 1.46, 0.574, 1.86);
        for (const r of sides)
          m.beam(white ? tiles : ivory, [x, y + h + 0.46, z], [x + r * 0.801, y + h - 0.16, z], 0.082, 0.277);
        m.box(0x131a21, x, y + h + 0.04, z + s * 0.096, 0.39, 0.21, 0.036);
      }
    }
    m.box(crow ? gold : dark, x, y + h, 0, w + 0.43, 0.095, d + 0.5);
    const cap = new Model();
    cap.name = 'keep-roof';
    roof(cap, x, y + h + 0.033, 0, w + 0.76, d + 0.709, last ? 0.572 : 0.407, tiles);
    m.add(cap);
    if (last)
      for (const s of sides) {
        const xx = x + s * (w + 0.76) * 0.246;
        m.beam(crow ? gold : slate, [xx, y + h + 0.666, 0], [xx + s * 0.128, y + h + 0.923, 0], 0.12);
        m.oval(crow ? gold : slate, xx, y + h + 0.694, 0, 0.252, 0.172, 0.147);
      }
  }
  return m;
}

export function izumo(kagura: boolean) {
  const m = new Model();
  const w = kagura ? 4.78 : 3.85;
  m.box(0xa7a39a, 0, 0.138, 0, w + 0.231, 0.276, 2.76);
  m.box(wood, 0, 1.07, -0.395, w - 0.34, 1.597, 1.61);
  for (let j = -4; j <= 4; j++) {
    const x = w * j * 0.109;
    m.box(dark, x, 1.03, 0.431, w * 0.095, 1.469, 0.099);
    for (let n = -1; n <= 1; n++) m.box(0xcf9860, x + 0.127 * n, 1.03, 0.502, 0.04, 1.469, 0.057);
  }
  for (const s of sides)
    for (const k of [0.443, 0.272]) {
      m.post(0x875539, s * w * k, 1.1, 1.07, 0.211, 1.696);
      m.post(dark, s * w * k, 0.348, 1.07, 0.26, 0.161);
    }
  for (const y of [1.6, 1.82]) m.box(wood, 0, y, 1.026, w + 0.26, 0.139, 0.216);
  roof(m, 0, 1.92, 0, w + 0.79, 3.41, kagura ? 0.844 : 1.294, 0x51493e);
  const ridge = kagura ? 2.794 : 3.24;
  for (const s of sides) {
    for (const t of sides)
      m.beam(
        0xb99257,
        [s * w * 0.27, ridge - 0.25, t * 0.34],
        [s * w * 0.27, ridge + 0.51, -t * 0.39],
        0.115,
      );
  }
  for (let i = -2; i <= 2; i++) m.box(0xb59057, i * 0.39, ridge, 0, 0.16, 0.136, 0.75);
  const twist = new Model();
  twist.name = 'shimenawa';
  const length = w * 0.383;
  for (let i = -14; i <= 14; i++) {
    const t = i / 14,
      r = (1 - 0.694 * t * t) * (kagura ? 0.263 : 0.134);
    for (const s of sides) {
      const a = i * 1.158;
      twist.oval(
        s === 1 ? 0xe3bd73 : 0xbc8c43,
        t * length,
        1.36 + 0.264 * t * t + s * Math.cos(a) * r * 0.411,
        1.342 + s * Math.sin(a) * r * 0.411,
        0.195,
        1.54 * r,
        1.54 * r,
      );
    }
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * length * 0.411;
    twist.part(taper, 0xd7a950, x, 1.086, 1.36, kagura ? 0.463 : 0.27, kagura ? 0.44 : 0.29, 0.38);
    twist.box(ivory, x + 0.085, 0.92, 1.532, 0.111, 0.205, 0.032).rotation.z = 0.31;
  }
  m.add(twist);
  return m;
}

export function nageiredo() {
  const m = new Model();
  m.part(crag, 0x948879, -0.11, 1.92, -0.89, 4.44, 4.22, 1.834);
  m.part(crag, 0x6f6762, 0, 3.61, -0.219, 4.594, 0.934, 2.133);
  m.part(crag, 0x777165, -1.19, 0.788, 0, 2.094, 1.831, 1.632);
  for (let i = -2; i <= 2; i++) {
    const h = 0.89 + 0.164 * i;
    m.post(dark, i * 0.6, 1.538 - h / 2, 0.753, 0.124, h);
    m.beam(wood, [i * 0.6, 1.54 - h, 0.753], [i * 0.57, 1.51, -0.536], 0.11);
  }
  m.box(wood, 0, 1.579, 0.254, 3.29, 0.18, 1.511);
  m.box(0x7b4d34, 0.11, 2.202, 0.038, 2.375, 1.206, 1.041);
  for (let i = -2; i <= 2; i++) m.box(dark, 0.11 + 0.441 * i, 2.152, 0.583, 0.304, 0.89, 0.041);
  roof(m, 0.113, 2.755, 0.239, 3.336, 1.973, 0.643, 0x433836);
  return m;
}

// Six feet, two independent pairs of braces, and a cypress-bark cap above the crossbeam.
export function itsukushimaGate() {
  const m = new Model();
  m.oval(0x319ba9, 0, 0.082, 0, 4.932, 0.181, 2.614);
  for (const s of sides) {
    const x = s * 1.173;
    m.beam(red, [x * 1.09, 0.139, 0], [x, 3.243, 0], 0.359, 0.376);
    for (const z of [-0.776, 0.776]) {
      m.post(red, x * 1.052, 0.927, z, 0.215, 1.642).name = 'outrigger';
      m.box(slate, x * 1.052, 1.758, z, 0.258, 0.078, 0.26);
      m.oval(0xacded4, x * 1.052, 0.167, z, 0.441, 0.07, 0.365);
    }
    m.box(red, x * 1.052, 1.292, 0, 0.18, 0.179, 2.011);
    for (const t of sides) m.beam(slate, [0, 3.497, t * 0.02], [s * 2.445, 3.656, t * 0.183], 0.169, 0.281);
    m.beam(red, [0, 3.163, 0], [s * 2.29, 3.309, 0], 0.322, 0.38);
  }
  m.box(red, 0, 2.565, 0, 3.962, 0.216, 0.235);
  m.box(gold, 0, 2.92, 0.145, 0.414, 0.652, 0.078);
  m.box(0x18313d, 0, 2.92, 0.193, 0.344, 0.58, 0.045);
  return m;
}

export function shrineWalk(sea: boolean) {
  const m = new Model();
  const tint = sea ? red : wood;
  m.box(sea ? 0x2a94a0 : 0x8eaa56, 0, 0.074, 0, 6.343, 0.154, 2.782);
  for (let i = -6; i <= 6; i++)
    for (const s of sides) {
      m.post(tint, i * 0.431, 0.931, 0.435 * s, 0.118, 1.622);
    }
  m.box(0xb4885d, 0, 0.573, 0, 5.825, 0.176, 1.09);
  for (const s of sides) {
    m.box(tint, 0, 0.931, 0.467 * s, 5.698, 0.078, 0.089);
    roof(m, 1.57 * s, 1.643, 0, 3.042, 1.543, 0.49, 0x633e30);
  }
  m.box(tint, 0, 1.364, -0.34, 2.054, 1.812, 1.306);
  for (let i = -1; i <= 1; i++) m.box(ivory, i * 0.6, 1.376, 0.32, 0.493, 1.283, 0.048);
  roof(m, 0, 2.231, -0.176, 2.864, 2.096, 0.932, 0x613b2d);
  return m;
}
