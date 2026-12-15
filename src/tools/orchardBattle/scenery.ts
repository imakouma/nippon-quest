import { createRng } from '../../core/rng';
import { model, type Vec, type Model } from './geometry';

const { sin, cos, PI } = Math;
export function meadow() {
  const m = model();
  m.face('#ffffff', [-70, 0, -70], [-70, 0, 70], [70, 0, 70], [70, 0, -70]);
  return m;
}

// Distant scenery falls away into a cooler palette over the orchard ridge.
export function horizon() {
  const m = model(),
    rng = createRng('iwaki');
  for (let i = 0; i < 33; i++) {
    const a = (i * 2 * PI) / 33,
      r = 30 + 6 * rng.next(),
      h = 2.5 + 3.7 * rng.next();
    m.ell('#559692', sin(a) * r, -2, cos(a) * r, 8, h + 2, 6, 0, a, 0, 12);
    m.ell('#86bb52', sin(a) * 18, -2, cos(a) * 18, 6, 3 + rng.next() * 2.5, 5, 0, a, 0, 10);
    if (i % 3 === 0) {
      for (let j = -3; j <= 3; j++) {
        const t = a + j * 0.054;
        m.ell(
          '#ffffff',
          sin(t) * 41,
          6.5 + sin(a * 4) * 2.5,
          cos(t) * 41,
          3,
          2.8 - j * j * 0.21,
          2,
          0,
          t,
          0,
          10,
        );
      }
    }
    for (let j = 0; j < 4; j++) {
      const t = a + j * 0.053,
        b = sin(t) * 16,
        z = cos(t) * 16;
      const top = 1.78 + rng.next() * 1.78;
      m.ell('#437551', b, top * 0.39, z, 1.16, top * 0.6, 1.07, 0, t, 0, 8);
      m.ell('#47824e', b, top * 0.78, z, 0.83, 0.47 * top, 0.79, 0, t, 0, 8);
    }
  }
  return m;
}

function house(m: Model, x: number, z: number) {
  const wall = '#ffe7b6',
    trim = '#984d35',
    tile = '#be4231';
  m.face(wall, [x - 2, 0, z], [x + 2, 0, z], [x + 2, 2.4, z], [x - 2, 2.4, z]);
  for (const s of [-1, 1]) {
    const a = x + s * 2;
    m.face(wall, [a, 0, z], [a, 2.4, z], [a, 2.4, z - 3], [a, 0, z - 3]);
    m.face(trim, [a, 2.4, z], [a, 3.66, z - 1.5], [a, 2.4, z - 3]);
    m.rod(trim, [a, 0, z], [a, 2.5, z], 0.11);
    const edge = z - 1.5 + s * 1.98;
    m.face(
      tile,
      [x + 2.33, 3.67, z - 1.5],
      [x + 2.33, 2.2, edge],
      [x - 2.33, 2.2, edge],
      [x - 2.33, 3.67, z - 1.5],
    );
    for (let j = -11; j <= 11; j++)
      m.rod('#e36440', [x + j * 0.21, 3.69, z - 1.5], [x + j * 0.21, 2.21, edge], 0.059, 0.055, 6);
    m.rod(trim, [x - 2.34, 2.2, edge], [x + 2.34, 2.2, edge], 0.1);
    const u = x + s * 1.25;
    m.face(
      '#527786',
      [u - 0.37, 0.88, z + 0.02],
      [u + 0.37, 0.88, z + 0.02],
      [u + 0.37, 1.65, z + 0.02],
      [u - 0.37, 1.65, z + 0.02],
    );
    for (let j = -1; j <= 1; j++) {
      m.rod('#ffefc3', [u + j * 0.37, 0.83, z + 0.05], [u + j * 0.37, 1.66, z + 0.05], 0.042);
      m.rod('#ffefc3', [u - 0.41, 1.26 + j * 0.39, z + 0.05], [u + 0.41, 1.26 + j * 0.39, z + 0.05], 0.042);
    }
  }
  m.face(
    '#704635',
    [x - 0.47, 0, z + 0.01],
    [x + 0.47, 0, z + 0.01],
    [x + 0.47, 1.81, z + 0.01],
    [x - 0.47, 1.81, z + 0.01],
  );
  m.rod('#d79550', [x - 0.59, 1.89, z + 0.03], [x + 0.59, 1.89, z + 0.03], 0.09);
  m.ell('#ffc55a', x + 0.34, 0.89, z + 0.08, 0.07, 0.07, 0.07);
  m.rod('#ad674b', [x + 1.44, 2.7, z - 1], [x + 1.44, 4.1, z - 1], 0.28, 0.28, 4);
}
export function orchard() {
  const m = model(),
    r = createRng('fuji-orchard'),
    rand = r.next;
  function tree(x: number, z: number, s: number) {
    const y = 3.02 * s;
    const bark = '#8e5129';
    m.rod(bark, [x, -0.05, z], [x - 0.14, y, z], 0.31 * s, 0.15 * s, 9);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3,
        b = x + 1.08 * s * cos(a),
        d = z + 1.08 * s * sin(a),
        h = y + rand() * 0.38;
      m.rod('#99562c', [x - 0.06, y * 0.37, z], [b, h, d], 0.16 * s, 0.076 * s, 7);
      m.rod('#764024', [x, 0.32, z], [x + 0.58 * cos(a), -0.025, z + 0.58 * sin(a)], 0.17, 0.077, 6);
      m.ell(i % 2 ? '#579939' : '#478239', b, h, d, 1.04 * s, 0.98 * s, 1.07 * s, 0, a, 0, 10);
      for (let j = 0; j < 4; j++) {
        const t = a + j * 1.57;
        m.ell(
          r.pick(['#68aa32', '#83bd38', '#98c93e', '#3f8b3a']),
          b + 0.61 * s * sin(t),
          h + (0.24 + rand() * 0.57) * s,
          d + 0.59 * s * cos(t),
          0.76 * s,
          0.67 * s,
          0.72 * s,
          0,
          t,
          0,
          8,
        );
      }
      for (let j = 0; j < 4; j++) {
        const t = a + (j - 1.5) * 0.48,
          u = b + cos(t) * s,
          v = d + sin(t) * s,
          w = h + (rand() - 0.7) * s;
        m.ell(j % 2 ? '#ef3820' : '#fc5124', u, w, v, 0.153 * s, 0.162 * s, 0.153 * s, 0, 0, 0, 9);
        m.ell('#a9cb38', u + 0.063 * s, w + 0.17 * s, v, 0.122 * s, 0.037 * s, 0.063 * s, 0, t, 0.41, 6);
      }
    }
    m.ell('#8fc23a', x, y + 1.03 * s, z, 1.44 * s, 1.14 * s, 1.29 * s, 0, 0, 0, 12);
  }
  house(m, -2.6, -12.2);
  for (const [x, z, s] of [
    [-6.5, -5.4, 1.15],
    [6, -6.8, 1],
    [-7.5, 1.7, 1.25],
    [7.6, 0.1, 1.17],
    [-8.3, 7, 1],
    [5.9, 7.5, 1.22],
    [-10.8, -10.4, 1],
    [2.7, -12, 0.8],
    [11, -10, 1.3],
    [-1, 12, 0.9],
  ] as Vec[])
    tree(x, z, s);
  // Staggered fence with an opening on the lane to the cottage.
  for (let i = 0; i < 42; i++) {
    if (i === 19 || i === 20 || i === 21 || i === 22) continue;
    const a = (i * 2 * PI) / 42,
      x = sin(a) * 9.25,
      z = cos(a) * 8.38;
    const b = a + (2 * PI) / 42;
    m.rod('#ba7539', [x, 0, z], [x, 1.05, z], 0.104, 0.098, 5);
    m.ell('#e6ac64', x, 1.045, z, 0.115, 0.047, 0.115, 0, 0, 0, 6);
    if (i !== 18)
      for (const h of [0.38, 0.79])
        m.rod('#d69248', [x, h, z], [sin(b) * 9.25, h, cos(b) * 8.38], 0.071, 0.071, 6);
  }
  for (let i = 0; i < 135; i++) {
    const a = rand() * PI * 2,
      d = 8.7 + rand() * 5.3;
    m.ell(
      r.pick(['#3c813a', '#468d41', '#79b138']),
      cos(a) * d,
      0.31,
      sin(a) * d,
      1.1,
      rand() * 0.68 + 0.35,
      0.91,
      0,
      0,
      0,
      7,
    );
  }
  // Individually placed clumps leave the centre readable at all camera angles.
  for (let i = 0; i < 2550; i++) {
    const a = rand() * PI * 2,
      d = 4.08 + rand() * 6.8;
    const x = cos(a) * d,
      z = sin(a) * d * 0.94;
    const h = (0.07 + rand() * 0.19) * Math.min(1, (d - 3.8) * 0.85);
    for (let j = -1; j <= 1; j++) {
      const t = j * 0.069;
      m.face(
        r.pick(['#97cc45', '#6ca62c', '#4c932d', '#b4d345']),
        [x + t - 0.038, 0, z],
        [x + t + 0.038, 0, z],
        [x + t * 1.76 + 0.028, h * (j ? 0.73 : 1), z - 0.062],
      );
    }
    if (i % 12 === 0) {
      const y = h + 0.1;
      m.rod('#6a962d', [x, 0, z], [x, y, z], 0.014, 0.012, 4);
      const c = r.pick(['#fffde8', '#ffdb3a', '#fffdf0', '#ff907a', '#fffdf0']);
      for (let j = 0; j < 5; j++) {
        const t = j * PI * 0.4;
        m.ell(
          c,
          x + 0.064 * cos(t),
          y + 0.045 * sin(t),
          z + 0.047 * sin(t),
          0.059,
          0.038,
          0.056,
          -0.65,
          0,
          0,
          5,
        );
      }
      m.ell('#ffa82a', x, y + 0.018, z + 0.024, 0.048, 0.047, 0.048, 0, 0, 0, 6);
    }
  }
  for (let i = 0; i < 228; i++) {
    const a = rand() * PI * 2,
      d = rand() * 4.68;
    const s = 0.013 + rand() ** 3 * 0.057;
    m.ell(
      r.pick(['#e4ad64', '#f9d78c', '#c79654']),
      cos(a) * d,
      0.001,
      sin(a) * d,
      s,
      0.33 * s,
      s * 0.65,
      0,
      a,
      0,
      5,
    );
  }
  return m;
}
