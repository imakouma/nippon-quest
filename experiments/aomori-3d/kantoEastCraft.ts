import { CylinderGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const copper = 0x38635b,
  steel = 0x70828a,
  timber = 0x5b3827,
  red = 0xb73521,
  sand = 0xf6d191;
const slope = new CylinderGeometry(0.118, 0.5, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2);
const drum = new CylinderGeometry(0.5, 0.5, 1, 24).rotateZ(Math.PI / 2);

export function rail(kind: 'steam' | 'monorail' | 'trolley') {
  const m = new Model();
  const steam = kind === 'steam',
    air = kind === 'monorail',
    black = 0x252c35;
  if (air) {
    for (const x of [-2.18, 2.18]) {
      m.box(0x858983, x, 1, -0.516, 0.192, 2, 0.285);
      m.box(steel, x, 2.03, -0.204, 0.218, 0.19, 1.039);
      m.beam(steel, [x, 1.46, -0.516], [x, 2.02, 0.093], 0.115);
      m.box(0x909592, x, 0.116, -0.411, 0.554, 0.232, 0.721);
    }
    m.box(steel, 0, 2.123, 0.086, 4.986, 0.182, 0.353);
    for (const s of sides) m.box(black, s * 1.102, 1.862, 0.086, 0.583, 0.356, 0.169);
  } else {
    for (let i = -6; i <= 6; i++) m.box(timber, i * 0.36, 0.06, 0, 0.161, 0.116, 1.254);
    for (const s of sides) {
      m.box(steel, 0, 0.169, s * 0.351, 4.671, 0.103, 0.092);
      for (const x of steam ? [-1.74, -1.181, -0.446, 0.289, 1.09, 1.57] : [-1.509, -1.035, 1.035, 1.509]) {
        const r = steam && Math.abs(x) < 1.26 ? 0.696 : 0.4;
        m.post(black, x, 0.219 + r * 0.5, s * 0.425, r, 0.124).rotation.x = Math.PI / 2;
        m.post(steel, x, 0.219 + r * 0.5, s * 0.497, r * 0.636, 0.036).rotation.x = Math.PI / 2;
      }
      if (steam) m.box(0xc29264, -0.45, 0.574, s * 0.541, 1.646, 0.083, 0.057);
    }
    m.box(black, 0, 0.746, 0, 4.038, 0.237, 1.012);
  }
  if (steam) {
    m.part(drum, black, -0.53, 1.244, 0, 2.733, 0.925, 0.925);
    for (let i = -2; i <= 2; i++) m.part(drum, steel, -0.528 + i * 0.579, 1.244, 0, 0.035, 0.953, 0.953);
    m.box(black, 1.313, 1.31, 0, 1.09, 1.126, 1.126);
    m.box(slate, 1.291, 1.917, 0, 1.438, 0.153, 1.339);
    for (const s of sides) {
      m.box(0x6089a2, 1.195, 1.466, s * 0.572, 0.481, 0.52, 0.047);
      m.box(0xde982b, 1.228, 1.067, s * 0.578, 0.42, 0.131, 0.064);
      m.box(black, -1.499, 1.203, s * 0.507, 0.941, 0.76, 0.079);
    }
    m.post(black, -1.328, 1.776, 0, 0.266, 0.59);
    m.post(steel, -1.328, 2.036, 0, 0.355, 0.102);
    m.oval(black, -0.291, 1.728, 0, 0.651, 0.407, 0.429);
    m.part(drum, sand, -1.938, 1.583, 0, 0.091, 0.262, 0.262);
  } else {
    const y = air ? 1.238 : 1.279,
      z = air ? 0.086 : 0;
    m.box(air ? 0x32769c : 0xae4726, 0, y, z, 3.794, 0.872, 0.954);
    for (const s of sides) {
      m.box(air ? 0x6dcade : 0xf8b636, 0, y - 0.195, z + s * 0.49, 3.775, 0.098, 0.05);
      m.box(glass, s * 1.917, y + 0.101, z, 0.046, 0.446, 0.831);
      for (let j = -5; j <= 5; j++) {
        m.box(air ? glass : 0x493935, j * 0.327, y + 0.129, z + s * 0.486, 0.272, 0.398, 0.035);
        m.box(0x80b3b7, j * 0.327, y + 0.271, z + s * 0.507, 0.263, 0.086, 0.019);
      }
      for (const t of sides) m.oval(0xffeec2, s * 1.918, y - 0.264, z + t * 0.312, 0.058, 0.114, 0.121);
    }
    m.box(air ? silver : slate, 0, y + 0.466, z, 3.92, 0.121, 1.083);
  }
  return m;
}

export function bell() {
  const m = new Model();
  m.box(0x8c7a60, 0, 0.086, 0, 2.171, 0.172, 1.97);
  for (let floor = 0; floor < 3; floor++) {
    const w = 1.5 - floor * 0.14,
      y = 0.18 + floor * 1.423;
    for (const s of sides)
      for (const t of sides) {
        m.box(timber, (s * w) / 2, y + 0.746, (t * w) / 2, 0.125, 1.56, 0.125);
        m.box(0x986134, (s * w) / 2, y + 1.24, 0, 0.13, 0.133, w + 0.273);
        m.box(0x6f432b, 0, y + 1.24, (t * w) / 2, w + 0.273, 0.133, 0.13);
      }
    if (floor === 1) {
      m.box(0x945e39, 0, y + 0.661, 0, w, 1.12, w);
      for (let j = -4; j <= 4; j++)
        for (const s of sides) m.box(timber, j * 0.146, y + 0.61, s * w * 0.504, 0.045, 1.133, 0.064);
    }
    m.part(slope, slate, 0, y + 1.436, 0, w + 0.794, 0.485, w + 0.797);
  }
  m.post(copper, 0, 3.718, 0, 0.457, 0.629);
  m.post(0x4c6c60, 0, 3.431, 0, 0.574, 0.071);
  m.box(slate, 0, 4.739, 0, 0.937, 0.092, 0.127);
  return m;
}

export function pagoda() {
  const m = new Model();
  m.box(0x938a78, 0, 0.098, 0, 3.08, 0.196, 2.78);
  for (let i = 0; i < 3; i++) {
    const w = 1.89 - 0.2 * i,
      y = 0.204 + 1.2 * i;
    m.box(ivory, 0, y + 0.393, 0, w, 0.798, w);
    for (const s of sides) {
      for (let j = -2; j <= 2; j++) {
        m.box(red, j * w * 0.238, y + 0.383, s * w * 0.504, 0.088, 0.761, 0.115);
        m.box(red, s * w * 0.504, y + 0.383, j * w * 0.238, 0.115, 0.761, 0.088);
      }
      m.box(timber, 0, y + 0.376, s * w * 0.534, w * 0.386, 0.679, 0.051);
    }
    m.box(red, 0, y + 0.753, 0, w + 0.884, 0.148, w + 0.884);
    m.part(slope, slate, 0, y + 1.062, 0, w + 1.197, 0.547, w + 1.197);
  }
  m.post(0xdfad44, 0, 4.581, 0, 0.089, 1.6);
  for (let j = 0; j < 7; j++) m.post(0xb88b30, 0, 4.063 + j * 0.118, 0, 0.399 - j * 0.027, 0.062);
  return m;
}

export function torii(kind: 'cypress' | 'vermilion' | 'triple') {
  const m = new Model(),
    triple = kind === 'triple';
  const tint = triple ? 0xdcded1 : kind === 'vermilion' ? red : 0x855733;
  for (const offset of triple ? [-1.742, 0, 1.742] : [0]) {
    const f = offset ? 0.632 : 1;
    for (const s of sides) {
      const x = offset + s * 1.066 * f;
      m.post(0x726f69, x, 0.159, 0, 0.496 * f, 0.318);
      m.post(tint, x, 1.299 * f, 0, 0.209 * f, 2.55 * f);
      m.beam(
        triple ? 0x828a84 : slate,
        [offset + s * 1.04 * f, 2.652 * f, 0],
        [offset + s * 1.717 * f, 2.799 * f, 0],
        0.136 * f,
        0.3 * f,
      );
    }
    m.box(tint, offset, 2.073 * f, 0, 2.953 * f, 0.142 * f, 0.179 * f);
    m.box(tint, offset, 2.539 * f, 0, 3.071 * f, 0.183 * f, 0.238 * f);
    m.box(triple ? 0x828a84 : slate, offset, 2.683 * f, 0, 2.316 * f, 0.153 * f, 0.308 * f);
    m.box(0xcfaa49, offset, 2.312 * f, 0.115 * f, 0.289 * f, 0.473 * f, 0.09 * f);
  }
  m.box(0xa39480, 0, 0.055, 0, triple ? 5.56 : 3.226, 0.11, 1.373);
  for (const s of sides) {
    m.box(0xb5ab9c, 0, 0.037, s * 0.82, 1.626, 0.074, 0.292);
    m.box(0xbfb6a9, 0, 0.019, s * 1.104, 1.698, 0.038, 0.285);
  }
  return m;
}
export function stoneBuddha() {
  const m = new Model(),
    stone = 0x82827a;
  m.post(0x716d60, 0, 0.126, 0, 2.743, 0.252);
  m.post(0x979283, 0, 0.317, 0, 2.39, 0.197);
  m.oval(stone, 0, 1.18, 0, 1.59, 1.956, 1.258);
  m.oval(0x88867c, 0, 2.419, 0, 1.195, 1.372, 1.152);
  m.oval(0x696f66, 0, 2.842, -0.059, 1.24, 0.87, 1.205);
  m.oval(0x696f66, 0, 3.253, -0.063, 0.531, 0.317, 0.57);
  for (const s of sides) {
    m.oval(stone, s * 0.599, 2.359, 0, 0.193, 0.5, 0.202);
    m.oval(0x454943, s * 0.227, 2.396, 0.524, 0.228, 0.057, 0.074);
    m.oval(stone, s * 0.515, 0.661, 0.253, 1.104, 0.561, 1.365);
    m.oval(0x93928a, s * 0.724, 1.39, 0.197, 0.535, 1.391, 0.648).rotation.z = 0.362 * s;
    m.oval(0x9b9b8d, s * 0.263, 1.074, 0.679, 0.644, 0.271, 0.339);
  }
  return m;
}

export function reservoir() {
  const m = new Model();
  m.box(0x728992, 0, 0.091, 0, 4.97, 0.182, 2.743);
  for (let i = -2; i <= 2; i++) {
    m.box(silver, i * 0.979, 1.969, 0, 0.291, 0.214, 2.715);
    for (const s of sides) {
      m.box(0x93938b, i * 0.979, 1.032, 0.917 * s, 0.267, 1.797, 0.396);
      m.box(0xc3bfb1, i * 0.979, 1.773, 0.917 * s, 0.41, 0.301, 0.541);
    }
  }
  for (const s of sides) m.box(0xa9ada7, 0, 2.077, 0.917 * s, 4.841, 0.168, 0.297);
  return m;
}
