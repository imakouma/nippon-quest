import { CylinderGeometry, SphereGeometry } from 'three';
import { Model, glass, ivory, sides, slate, silver } from './model';

const hip = new CylinderGeometry(0.204, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const cap = new CylinderGeometry(0.252, 0.5, 1, 12);
const dome = new SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const gold = 0xfec455;

export function aquarium() {
  const m = new Model();
  m.box(0x889391, 0, 0.098, 0, 4.396, 0.196, 2.67);
  m.box(0x296298, 0, 1.482, 0, 4.057, 2.681, 2.381);
  for (const s of sides) {
    for (let j = 0; j < 5; j++)
      for (let i = -4; i <= 4; i++) {
        const highlight = Math.abs(i + 2 * Math.sin(j * 1.386)) < 1.684;
        m.box(highlight ? 0x64bada : 0x336fa7, i * 0.439, 0.789 + j * 0.37, s * 1.206, 0.421, 0.35, 0.056);
      }
    m.box(0xb73436, s * 1.611, 2.458, 0, 1.189, 1.449, 2.573);
    m.box(0x8e2733, s * 1.611, 3.199, 0, 1.252, 0.092, 2.619);
    m.box(glass, 0, 0.528, s * 1.32, 1.584, 0.712, 0.229);
    m.box(silver, 0, 0.92, s * 1.423, 1.925, 0.105, 0.632);
    m.part(hip, 0x317696, 0, 2.922, s * 0.555, 2.4, 0.622, 1.503);
    for (let i = 0; i < 4; i++) m.box(0x66adcc, s * 2.047, 1.121, i * 0.539 - 0.799, 0.059, 0.957, 0.409);
  }
  return m;
}

export function ebisu() {
  const m = new Model();
  m.box(0x3f8797, 0, 0.062, 0, 4.601, 0.126, 2.954);
  m.box(0xb6a391, 0, 0.552, 0, 2.131, 0.218, 3.061);
  for (const s of sides) {
    m.box(0x8e8c81, 0, 0.285, s * 1.373, 4.613, 0.407, 0.35);
    m.box(slate, s * 1.04, 0.915, 0, 0.086, 0.075, 3.105);
    for (let i = -3; i <= 3; i++) m.post(slate, s * 1.04, 0.773, i * 0.466, 0.068, 0.416);
    for (let j = 0; j < 3; j++) {
      const x = (1.329 + j * 0.344) * s,
        h = 1.113 + ((j + 2 * s + 3) % 3) * 0.374;
      m.box(glass, x, h / 2 + 0.44, -1.374, 0.345, h, 0.424);
      m.box([0xe85239, 0xfcda5e, 0x63c1ce][j]!, x, h / 2 + 0.56, -1.143, 0.293, h * 0.753, 0.065);
      for (let i = 0; i < 3; i++) m.box(ivory, x, 0.876 + i * 0.263, -1.095, 0.183, 0.082, 0.032);
    }
  }
  return m.bridgeEnds(1.53, 0.661, 2.05, 0, 0, true);
}

export function rugby() {
  const m = new Model();
  m.box(0x888d89, 0, 0.09, 0, 4.928, 0.18, 3.817);
  for (let i = -4; i <= 4; i++) m.box(i % 2 ? 0x4d943c : 0x60a946, i * 0.438, 0.187, 0, 0.439, 0.05, 2.286);
  for (const s of sides) {
    m.box(ivory, 0, 0.22, s * 1.103, 3.927, 0.022, 0.041);
    m.box(ivory, s * 1.756, 0.22, 0, 0.048, 0.022, 2.223);
    for (const t of sides) m.post(ivory, 1.76 * s, 0.743, 0.258 * t, 0.051, 1.066);
    m.box(ivory, 1.76 * s, 0.602, 0, 0.049, 0.045, 0.543);
    for (let j = 0; j < 4; j++)
      m.box(j % 2 ? 0x3880a2 : 0x376388, 0, 0.295 + j * 0.148, s * (1.284 + 0.158 * j), 4.342, 0.244, 0.172);
    for (let j = -3; j <= 3; j++) m.post(silver, j * 0.694, 0.671, 1.815 * s, 0.083, 1.132);
    m.box(ivory, 0, 1.293, s * 1.694, 4.578, 0.11, 0.604).rotation.x = -s * 0.25;
  }
  m.box(ivory, 0, 0.219, 0, 0.045, 0.019, 2.208);
  return m;
}

export function expo() {
  const m = new Model();
  m.oval(0x77a344, 0, 0.111, 0, 4.935, 0.235, 2.275);
  m.part(cap, ivory, 0, 1.507, 0, 1.648, 2.667, 1.381);
  m.part(cap, ivory, 0, 3.12, 0, 0.862, 0.689, 0.779);
  m.post(gold, 0, 3.648, 0, 1.081, 0.264).rotation.x = Math.PI / 2;
  m.oval(ivory, 0, 2.323, 0.512, 0.843, 0.831, 0.418);
  for (const s of sides) {
    m.beam(ivory, [0, 2.044, 0], [1.025 * s, 2.48, 0], 0.563, 0.622);
    m.beam(ivory, [0.952 * s, 2.456, 0], [2.237 * s, 3.205, 0], 0.316, 0.391);
    m.beam(0xc44434, [s * 0.292, 0.6, 0.502], [s * 0.518, 1.771, 0.281], 0.102);
    m.beam(0xc44434, [s * 0.518, 1.771, 0.281], [s * 0.311, 1.441, 0.479], 0.105);
  }
  return m;
}

export function clockTower(modern: boolean) {
  const m = new Model(),
    tint = modern ? ivory : 0x663b2a;
  const w = modern ? 2.251 : 1.622;
  m.box(0x97928c, 0, 0.157, 0, w + 0.91, 0.313, 2.029);
  m.box(tint, 0, 2.055, 0, w * 0.61, 3.64, 1.017);
  m.box(tint, 0, 3.365, 0, w, 0.986, 1.342);
  for (const s of sides) {
    for (let i = 0; i < 7; i++)
      m.box(
        modern ? glass : 0x9e7050,
        0,
        0.603 + i * 0.357,
        s * 0.527,
        w * 0.47,
        modern ? 0.258 : 0.059,
        0.073,
      );
    m.post(ivory, 0, 3.38, s * 0.69, 0.825, 0.073).rotation.x = Math.PI / 2;
    m.box(slate, 0.117 * s, 3.381, s * 0.751, 0.243, 0.05, 0.038);
    m.box(slate, 0, 3.505, s * 0.751, 0.049, 0.261, 0.038);
  }
  if (modern) {
    m.part(dome, silver, 0, 3.836, 0, 2.468, 1.349, 1.96);
    m.box(0x3e7595, 0, 0.68, -0.213, 4.031, 1.301, 2.393);
  } else {
    for (let j = 0; j < 2; j++) m.part(hip, slate, 0, 2.765 + j * 1.233, 0, 2.198, 0.659, 1.84);
  }
  return m;
}

export function tahoto(red: boolean) {
  const m = new Model(),
    paint = red ? 0xbf3b27 : 0x773f22;
  m.box(0x8c877a, 0, 0.11, 0, 3.143, 0.222, 2.912);
  m.box(ivory, 0, 0.744, 0, 2.232, 1.068, 2.231);
  m.oval(ivory, 0, 1.747, 0, 2.167, 1.302, 2.167);
  m.post(paint, 0, 2.34, 0, 1.483, 0.711);
  for (const s of sides)
    for (let j = -2; j <= 2; j++) {
      m.box(paint, s * 1.123, 0.736, j * 0.539, 0.118, 1.062, 0.125);
      m.box(paint, j * 0.539, 0.736, s * 1.123, 0.118, 1.062, 0.125);
      m.box(glass, j * 0.226, 2.356, s * 0.722, 0.121, 0.376, 0.055);
    }
  for (let i = 0; i < 2; i++) {
    const w = 3.353 - i * 0.466;
    m.box(paint, 0, 1.266 + i * 1.374, 0, w, 0.121, w);
    m.part(hip, slate, 0, 1.546 + i * 1.374, 0, w + 0.145, 0.525, w + 0.145);
  }
  m.post(slate, 0, 3.689, 0, 0.082, 1.132);
  for (let i = 0; i < 6; i++) m.post(gold, 0, 3.366 + i * 0.117, 0, 0.38 - 0.028 * i, 0.045);
  return m;
}
