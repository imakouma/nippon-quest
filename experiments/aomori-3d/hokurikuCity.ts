import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { Model, ivory, glass, silver, slate, sides } from './model';
import { bank } from './ouNorthCity';
import { civic } from './ouSouthSites';

const hip = new CylinderGeometry(0.235, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const dome = new SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const lens = new TorusGeometry(0.418, 0.063, 8, 24);
const copper = 0x41756b;
const ink = 0x243942;

export function minatopia() {
  const m = new Model();
  m.box(0x988779, 0, 0.089, 0, 4.655, 0.181, 2.425);
  m.box(0xf0e5ca, 0, 0.928, 0, 4.341, 1.649, 2.081);
  m.part(hip, copper, 0, 1.999, 0, 4.753, 0.736, 2.464);
  for (const x of [-1.774, 1.774, 0]) {
    const centre = x === 0;
    m.box(ivory, x, 1.098, 0, centre ? 1.061 : 0.855, 1.988, 2.377);
    m.part(hip, copper, x, 2.262, 0, centre ? 1.311 : 1.043, 0.448, 2.71);
  }
  for (const s of sides) {
    for (const y of [0.364, 1.049, 1.752]) m.box(0xae8668, 0, y, 1.097 * s, 4.434, 0.102, 0.261);
    for (let i = -5; i <= 5; i++) {
      const z = (Math.abs(i) >= 4 || Math.abs(i) <= 1 ? 1.207 : 1.061) * s;
      for (const y of [0.667, 1.394]) {
        m.box(0xb3977b, i * 0.387, y, z, 0.278, 0.558, 0.052);
        m.box(glass, i * 0.387, y, z + s * 0.036, 0.209, 0.471, 0.027);
        m.box(ivory, i * 0.387, y + 0.074, z + s * 0.053, 0.204, 0.04, 0.027);
      }
    }
    m.box(copper, 0, 1.079, s * 1.369, 1.187, 0.141, 0.476);
    for (const x of [-0.469, 0.469]) m.post(ivory, x, 0.572, s * 1.517, 0.086, 0.956);
  }
  m.post(ivory, 0, 2.602, 0, 0.862, 0.722);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.box(glass, 0.429 * Math.sin(a), 2.665, 0.429 * Math.cos(a), 0.154, 0.339, 0.036).rotation.y = a;
  }
  m.part(dome, copper, 0, 2.961, 0, 1.02, 1.184, 1.02);
  m.post(0x978150, 0, 3.68, 0, 0.063, 0.387);
  return m;
}

export function cityTower(kind: 'messe' | 'cityhall' | 'tulip') {
  const m = new Model();
  const tall = kind === 'messe';
  if (kind === 'tulip') {
    m.post(0xa9a392, 0, 0.065, 0, 2.37, 0.131);
    m.post(0xcd3430, 0, 1.47, 0, 0.356, 2.94);
    for (let i = 0; i < 7; i++) m.post(ivory, 0, 0.41 + i * 0.306, 0, 0.395, 0.052);
    m.post(0xe34734, 0, 2.594, 0, 1.396, 0.257);
    m.post(glass, 0, 2.84, 0, 1.298, 0.266);
    m.post(0xfccc43, 0, 3.039, 0, 1.486, 0.123);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3;
      m.oval(
        i % 2 ? 0xffc83f : 0xee3934,
        0.418 * Math.sin(a),
        3.395,
        0.418 * Math.cos(a),
        0.398,
        0.798,
        0.387,
      );
    }
    return m;
  }
  const tint = tall ? 0x6295a7 : 0x927963;
  const h = tall ? 5.387 : 3.999;
  m.box(0x868179, 0, 0.113, 0, 3.179, 0.226, 1.92);
  m.box(tint, 0.43, h * 0.5, 0, 1.365, h, 1.346);
  m.box(0xe3ddca, -0.591, 0.654, 0.048, 1.818, 1.173, 1.517);
  for (const s of sides) {
    for (let i = 0; i < (tall ? 13 : 8); i++) {
      const y = 0.452 + i * 0.372;
      m.box(glass, 0.44, y, 0.687 * s, 1.253, 0.179, 0.035);
      m.box(ivory, 0.44, y + 0.126, 0.695 * s, 1.31, 0.057, 0.064);
      m.box(glass, 0.43 + 0.693 * s, y, 0, 0.036, 0.151, 1.154);
    }
    for (const x of [-0.165, 0.428, 1.055]) m.box(silver, x, h * 0.519, 0.719 * s, 0.063, h * 0.958, 0.079);
    for (const y of [0.483, 0.89]) m.box(glass, -0.625, y, 0.048 + 0.77 * s, 1.596, 0.249, 0.052);
  }
  if (tall) {
    m.box(glass, 0.43, h - 0.225, 0, 1.429, 0.262, 1.432);
    m.box(silver, 0.43, h + 0.032, 0, 1.454, 0.097, 1.453);
    m.box(0xc8d6d7, 0.515, h + 0.181, 0, 1.029, 0.298, 0.891);
  } else {
    m.post(tint, 0.43, h - 0.384, 0, 1.803, 0.268);
    m.post(glass, 0.43, h - 0.121, 0, 1.712, 0.335);
    m.post(ivory, 0.43, h + 0.069, 0, 1.819, 0.087);
    m.part(dome, copper, 0.43, h + 0.108, 0, 1.755, 0.959, 1.755);
  }
  return m;
}

// Vertical fins catch the light from both sides of the art museum's glazed facade.
export function glassGallery(prefectural: boolean) {
  const m = new Model();
  const h = prefectural ? 1.985 : 2.855;
  m.box(0x9f9484, 0, 0.077, 0, 4.429, 0.158, 2.388);
  m.box(prefectural ? ivory : 0x587986, 0, h / 2, 0, 4.162, h, 2.134);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      m.box(i % 2 ? glass : 0x69a1ad, 0, 0.364 + i * h * 0.225, s * 1.086, 4.008, h * 0.192, 0.047);
      m.box(prefectural ? ivory : 0x91a4ab, 0, 0.455 + i * h * 0.225, 1.109 * s, 4.182, 0.05, 0.072);
    }
    for (let i = -11; i <= 11; i++) {
      const x = i * 0.177;
      const fin = prefectural ? ivory : i % 4 === 0 ? 0xd8caad : 0xaabfc4;
      const length = prefectural ? 0.069 : 0.155 + 0.091 * Math.sin(i * 2.148);
      m.box(
        fin,
        x,
        h / 2 + 0.106,
        s * (1.132 + length * 0.37),
        prefectural ? 0.054 : 0.089,
        h - 0.074,
        length,
      ).rotation.y = prefectural ? 0 : Math.sin(i) * 0.415;
    }
    for (let i = -5; i <= 5; i++) m.box(silver, 2.097 * s, h * 0.5, i * 0.187, 0.091, h, 0.045);
  }
  m.box(ivory, 0, h + 0.039, 0, 4.351, 0.148, 2.382);
  m.box(0xb4c8ca, 0, h + 0.116, 0, 3.987, 0.061, 1.954);
  m.box(glass, -0.44, 0.489, 1.291, 1.194, 0.779, 0.066);
  m.box(ivory, -0.44, 0.886, 1.404, 1.553, 0.089, 0.617);
  if (prefectural) {
    m.oval(0xe78934, 0.712, h + 0.354, 0.071, 0.617, 0.498, 0.723);
    m.oval(0xe8b146, 1.257, h + 0.44, -0.116, 0.652, 0.59, 0.577);
  }
  return m;
}

export function dinosaur(museum: boolean) {
  const m = new Model();
  m.oval(0x7aaa4d, 0, 0.102, 0, 5.612, 0.284, 3.285);
  if (museum) {
    m.box(0xacb1b1, 0.15, 0.477, -0.414, 4.228, 0.733, 1.646);
    m.box(glass, 0.14, 0.68, 0.421, 4.222, 0.307, 0.06);
    m.box(ivory, 0.11, 0.896, -0.401, 4.35, 0.165, 1.854);
    // The silver egg projects through the horizontal entrance volume.
    m.oval(0xb6c6cf, 0.509, 1.537, -0.373, 3.128, 3.307, 2.641);
    for (let i = -2; i <= 4; i++) {
      const a = i * 0.276;
      const band = m.post(
        i % 3 ? 0x94a8b4 : 0xd6dfe1,
        0.509,
        1.537 + 1.65 * Math.sin(a),
        -0.373,
        3.152 * Math.cos(a),
        0.045,
      );
      band.scale.z *= 0.852;
    }
    m.box(slate, -1.317, 1.462, -0.152, 0.163, 1.101, 1.765);
    for (let i = 0; i < 7; i++)
      m.box(0xaba89c, -1.293 + i * 0.173, 1.902 - i * 0.131, -0.22, 0.182, 0.098, 1.534);
  }
  const d = new Model(),
    c = 0x31745c;
  d.oval(c, 0, 1.019, 0, 1.753, 0.866, 0.826);
  for (const s of sides) {
    for (const x of [-0.547, 0.56]) {
      d.oval(c, x, 0.58, 0.243 * s, 0.322, 1.077, 0.305);
      d.oval(0x3d6146, x - 0.053, 0.176, 0.24 * s, 0.377, 0.24, 0.293);
    }
    d.oval(0x315e46, -1.247, 2.044, 0.079 * s, 0.634, 0.321, 0.273);
    d.oval(0xfddc7b, -1.28, 2.117, 0.213 * s, 0.076, 0.071, 0.052);
  }
  d.beam(c, [-0.595, 1.047, 0], [-0.988, 1.977, 0], 0.339, 0.305);
  d.beam(c, [0.63, 1.029, 0], [1.41, 0.569, 0.165], 0.29);
  d.beam(c, [1.398, 0.559, 0.165], [2.003, 0.449, 0.29], 0.132);
  for (let i = -2; i <= 4; i++) d.oval(0x74a75b, i * 0.19, 1.402 - i * i * 0.018, 0, 0.172, 0.241, 0.13);
  if (museum) {
    d.scale.setScalar(0.568);
    d.position.set(-1.446, 0.211, 0.897);
  } else d.scale.setScalar(1.319);
  m.add(d);
  return m;
}

export function glasses() {
  const m = civic('glass');
  m.box(0xead6af, 0, 1.534, 1.324, 2.588, 1.186, 0.156);
  for (const s of sides) m.part(lens, ink, 0.508 * s, 1.543, 1.463);
  m.box(ink, 0, 1.633, 1.459, 0.226, 0.111, 0.129);
  return m;
}

export function westernGate() {
  const m = new Model();
  const base = bank('iwate-kokaido');
  base.scale.x = 0.749;
  m.add(base);
  for (const s of sides) m.box(0x815038, s * 0.589, 2.478, 0, 0.196, 1.621, 1.262);
  m.box(0xb87241, 0, 2.877, 0, 1.484, 1.117, 1.224);
  m.part(hip, copper, 0, 3.632, 0, 2.052, 0.58, 1.805);
  for (const s of sides)
    for (let i = -2; i <= 2; i++)
      m.box(
        [0x21617e, 0xffb23c, 0xc1393b, 0xf9cf86, 0x347487][i + 2]!,
        i * 0.212,
        2.974,
        s * 0.632,
        0.167,
        0.591,
        0.074,
      );
  m.post(0xb99a52, 0, 4.144, 0, 0.072, 0.56);
  return m;
}
