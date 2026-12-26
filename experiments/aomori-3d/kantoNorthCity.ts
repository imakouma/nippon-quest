import { ConeGeometry, CylinderGeometry, OctahedronGeometry } from 'three';
import { glass, ivory, Model, sides, slate, silver } from './model';

const brick = 0xb05138,
  gold = 0xffca60,
  red = 0xd73523,
  blue = 0x629db3;
const peak = new ConeGeometry(0.5, 1, 8);
const truss = new OctahedronGeometry(0.5);
const hip = new CylinderGeometry(0.19, 0.707, 1, 4).rotateY(Math.PI / 4);

export function skyscraper() {
  const m = new Model();
  m.box(0xaea695, 0, 0.125, 0, 3.8, 0.25, 2.29);
  m.box(0xbcc6c4, 0, 2.85, 0, 2.42, 5.42, 1.61);
  for (const s of sides) {
    m.box(0x8fa6a9, 1.16 * s, 2.84, 0, 0.34, 5.6, 1.72);
    m.box(silver, 1.05 * s, 5.66, 0, 0.6, 0.18, 1.77);
    for (let i = 0; i < 13; i++) {
      const y = 0.82 + i * 0.351;
      m.box(i % 3 ? glass : 0x417692, 0, y, 0.82 * s, 1.98, 0.248, 0.051);
      m.box(blue, 0, y + 0.055, 0.85 * s, 1.96, 0.085, 0.019);
      m.box(glass, 1.33 * s, y, 0, 0.042, 0.217, 1.19);
    }
    for (let i = -3; i <= 3; i++) m.box(0xcad5d1, i * 0.277, 2.94, 0.871 * s, 0.048, 4.61, 0.041);
    m.box(ivory, s * 1.456, 0.564, 0, 0.56, 0.76, 1.84);
    m.box(glass, s * 1.466, 0.602, 0.921, 0.452, 0.521, 0.034);
  }
  m.box(0x456a7d, 0, 0.559, 0.97, 1.82, 0.624, 0.44);
  m.box(silver, 0, 0.92, 1.09, 2.16, 0.106, 0.743);
  m.box(0x687b84, 0, 5.67, -0.11, 1.36, 0.19, 0.86);
  m.post(ivory, 0.48, 6.03, -0.21, 0.039, 0.74);
  return m;
}

export function civicTower(kind: 'art' | 'marine' | 'radio' | 'sphere') {
  const m = new Model();
  m.box(0x918e84, 0, 0.08, 0, 2.53, 0.16, 1.71);
  if (kind === 'sphere') {
    m.box(silver, 0, 0.79, 0, 2.41, 1.48, 1.64);
    for (let i = -3; i <= 3; i++) m.box(glass, i * 0.322, 0.86, 0.83, 0.191, 1.216, 0.055);
    m.box(0x6f8b95, 0.63, 1.543, -0.24, 0.89, 0.13, 0.94);
    m.oval(0xa3b4bf, -0.38, 1.92, 0, 1.44, 1.44, 1.44);
  } else if (kind === 'art') {
    // Alternating silver facets along the twisting spine of the Mito Art Tower.
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 0.455,
        x = 0.166 * Math.sin(a),
        z = 0.166 * Math.cos(a);
      m.part(
        truss,
        [0xbacfdb, 0x7d9aa8, 0xe4ecea][i % 3]!,
        x,
        0.422 + i * 0.486,
        z,
        1.29,
        1.048,
        1.29,
      ).rotation.y = a;
    }
    m.post(0xd5e2e1, 0, 2.193, 0, 0.385, 4.35);
  } else if (kind === 'marine') {
    for (const s of sides) {
      m.beam(ivory, [s * 0.51, 0.162, 0.21], [s * 0.234, 3.26, -0.07], 0.268, 0.564);
      m.box(blue, s * 0.104, 1.72, -0.031, 0.114, 3.109, 0.37);
    }
    m.post(0xa2352d, 0, 3.14, 0, 1.59, 0.32);
    m.post(glass, 0, 3.425, 0, 1.495, 0.29);
    m.post(ivory, 0, 3.66, 0, 1.729, 0.195);
    m.post(red, 0, 3.97, 0, 0.134, 0.46);
  } else {
    for (const s of sides)
      for (const t of sides) {
        m.beam(red, [s * 0.719, 0.15, t * 0.719], [s * 0.23, 3, t * 0.23], 0.136);
        for (let i = 0; i < 4; i++) {
          const y = 0.16 + i * 0.691,
            r = 0.719 - i * 0.118;
          m.beam(
            i === 2 ? ivory : red,
            [s * r, y, t * r],
            [-s * (r - 0.118), y + 0.691, t * (r - 0.118)],
            0.053,
          );
        }
      }
    for (let i = 0; i < 3; i++)
      m.post([ivory, glass, red][i]!, 0, 3 + i * 0.18, 0, i === 1 ? 1.29 : 1.484, 0.19);
    for (let i = 0; i < 5; i++) m.post(i % 2 ? ivory : red, 0, 3.59 + i * 0.229, 0, 0.238 - i * 0.038, 0.24);
  }
  return m;
}

export function church(stained: boolean) {
  const m = new Model(),
    stone = stained ? 0xd7b68a : 0xbcbba6;
  m.box(stone, 0, 1.018, 0, 3.59, 2.036, 2.15);
  m.part(hip, slate, 0, 2.29, 0, 3.87, 0.64, 2.39);
  for (const s of sides) {
    const x = 1.14 * s;
    m.box(stone, x, 1.64, 0.72, 0.95, 3.28, 1.13);
    for (const h of [1.78, 2.688, 3.17]) m.box(ivory, x, h, 0.72, 1, 0.096, 1.182);
    m.part(
      stained ? peak : hip,
      0x3c5c59,
      x,
      stained ? 3.85 : 3.48,
      0.72,
      1.152,
      stained ? 1.43 : 0.503,
      1.282,
    );
    for (const dx of [-0.173, 0.173]) {
      m.box(glass, x + dx, 2.253, 1.29, 0.192, 0.497, 0.045);
      m.post(glass, x + dx, 2.493, 1.29, 0.192, 0.06).rotation.x = Math.PI / 2;
    }
    for (const z of [-0.74, -0.23, 0.28, 0.79]) {
      m.box(0x705648, 1.81 * s, 0.977, z, 0.085, 1.169, 0.37);
      m.box(stained ? 0x5176c9 : glass, 1.866 * s, 1.02, z, 0.041, 1.017, 0.285);
      m.box(gold, 1.905 * s, 1.04, z, 0.021, 0.064, 0.28);
    }
  }
  m.post(0x6e453c, 0, 0.84, 1.117, 0.8, 0.185).rotation.x = Math.PI / 2;
  m.box(0x6e453c, 0, 0.421, 1.117, 0.8, 0.85, 0.185);
  m.post(0x3477a8, 0, 1.65, 1.109, 0.57, 0.131).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) m.box(ivory, 0, 1.65, 1.181, 0.55, 0.046, 0.026).rotation.z = (i * Math.PI) / 4;
  m.box(slate, 0, 2.828, 0, 0.074, 0.639, 0.072);
  m.box(slate, 0, 2.913, 0, 0.444, 0.074, 0.072);
  return m;
}

export function mill(warehouse: boolean) {
  const m = new Model(),
    n = warehouse ? 2 : 1;
  m.box(brick, 0, n * 0.46, 0, 4.422, n * 0.92, 1.905);
  m.part(hip, slate, 0, n * 0.92 + 0.308, 0, 4.69, 0.697, 2.25);
  for (const s of sides) {
    for (let i = -4; i <= 4; i++) {
      for (let j = 0; j < n; j++) {
        const y = 0.472 + j * 0.872;
        m.box(ivory, i * 0.469, y, s * 0.96, 0.321, 0.546, 0.048);
        m.box(glass, i * 0.469, y, s * 0.989, 0.256, 0.464, 0.035);
        m.box(ivory, i * 0.469, y, s * 1.013, 0.035, 0.485, 0.029);
      }
      m.box(0x573c2a, (i - 0.5) * 0.469, 0.455 * n, s * 0.963, 0.073, 0.91 * n, 0.092);
    }
    for (let i = 0; i <= n; i++) m.box(0x5e4232, 0, i * 0.91 + 0.023, s * 0.989, 4.5, 0.08, 0.09);
    if (warehouse) {
      m.post(ivory, 0, 0.666, s * 1.06, 1.154, 0.128).rotation.x = Math.PI / 2;
      m.post(0x372d2c, 0, 0.666, s * 1.133, 0.937, 0.068).rotation.x = Math.PI / 2;
      m.box(0x372d2c, 0, 0.33, s * 1.12, 0.939, 0.68, 0.138);
    } else m.box(0x674e38, s * 1.51, 0.386, 0.97, 0.568, 0.793, 0.199);
  }
  if (!warehouse) {
    m.box(0xdfddce, 0, 1.524, 0, 3.97, 0.526, 0.722);
    m.part(hip, slate, 0, 1.905, 0, 4.23, 0.365, 1.049);
    m.post(brick, -1.7, 1.254, -0.839, 0.335, 2.508);
  }
  return m;
}

export function rocket(expo: boolean) {
  const m = new Model();
  m.box(0x969c96, 0, 0.085, 0, 3.568, 0.17, 1.882);
  m.box(ivory, -0.41, 0.659, -0.216, 2.71, 1.169, 1.367);
  for (const s of sides)
    for (let j = -3; j <= 3; j++)
      m.box(blue, -0.41 + j * 0.367, 0.637, -0.216 + s * 0.7, 0.306, 0.719, 0.074);
  if (expo) m.oval(silver, -0.62, 1.213, -0.206, 1.722, 1.376, 1.304);
  else m.box(0x4e7ba3, -0.426, 1.253, -0.207, 2.77, 0.144, 1.538);
  m.post(expo ? ivory : 0xeb9235, 1.335, 1.58, 0.455, 0.324, 2.924);
  m.part(peak, ivory, 1.335, 3.347, 0.455, 0.38, 0.678, 0.38);
  for (const s of sides) {
    m.post(ivory, 1.335 + s * 0.221, 0.825, 0.455, 0.133, 1.346);
    m.part(peak, silver, 1.335 + s * 0.221, 1.589, 0.455, 0.145, 0.215, 0.145);
  }
  for (const y of [0.71, 2.13, 2.77]) m.post(red, 1.335, y, 0.455, 0.331, 0.117);
  return m;
}

export function locomotive(station: boolean) {
  const m = new Model(),
    black = 0x27333b;
  m.box(0x716862, 0, 0.085, 0, 4.2, 0.17, 1.69);
  m.box(black, 0, 0.625, 0, 4, 0.301, 1.18);
  m.post(black, 0.35, 1.207, 0, 1.113, 2.766).rotation.z = Math.PI / 2;
  m.post(silver, 1.727, 1.222, 0, 0.925, 0.046).rotation.z = Math.PI / 2;
  m.post(black, 1.25, 1.802, 0, 0.337, 0.713);
  m.post(black, 1.25, 2.14, 0, 0.536, 0.113);
  m.box(black, -1.342, 1.335, 0, 1.067, 1.466, 1.28);
  m.box(slate, -1.348, 2.092, 0, 1.264, 0.12, 1.491);
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.728;
      m.post(0x3e4448, x, 0.489, s * 0.683, 0.644, 0.187).rotation.x = Math.PI / 2;
      m.post(silver, x, 0.489, s * 0.78, 0.438, 0.063).rotation.x = Math.PI / 2;
      m.post(0x3c4545, x, 0.489, s * 0.829, 0.332, 0.037).rotation.x = Math.PI / 2;
      if (station) m.box(blue, x, 1.197, s * 0.563, 0.469, 0.385, 0.062);
    }
    m.box(gold, -1.328, 1.593, s * 0.654, 0.662, 0.548, 0.054);
    m.box(red, 0, 0.753, s * 0.66, 4, 0.082, 0.069);
    m.box(silver, 0, 0.474, s * 0.856, 2.962, 0.088, 0.059);
  }
  if (station) m.box(0xc2cac7, 0, 0.282, 1.016, 4.219, 0.567, 0.39);
  return m;
}

export function float() {
  const m = new Model();
  for (const s of sides)
    for (const t of sides)
      m.post(0x502c23, s * 0.717, 0.419, t * 0.818, 0.811, 0.241).rotation.x = Math.PI / 2;
  m.box(0x8c4724, 0, 0.829, 0, 2.467, 0.373, 1.728);
  m.box(0x813e20, 0, 1.637, 0, 1.984, 1.419, 1.52);
  m.part(hip, slate, 0, 2.697, 0, 2.969, 0.785, 2.501);
  for (const s of sides)
    for (let i = -3; i <= 3; i++) {
      m.box(gold, i * 0.279, 1.62, s * 0.783, 0.116, 1.093, 0.063);
      m.oval(i % 2 ? red : ivory, i * 0.353, 2.155, s * 0.98, 0.304, 0.543, 0.318);
    }
  return m;
}
