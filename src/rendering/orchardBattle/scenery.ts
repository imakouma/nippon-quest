import { createRng } from '../../core/rng';
import { near, far, trainer } from './direction';
import { model, type Vec, type Model } from './geometry';

const { sin, cos, PI } = Math;

export const slope = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  const t = Math.min(1, Math.max(0, (d - 6) / 12));
  return (
    t *
      t *
      (3 - 2 * t) *
      (1.68 + 1.26 * sin(0.21 * x + 0.11 * z) + 0.72 * cos(0.32 * z) + 0.56 * sin(0.38 * x - 0.21 * z)) +
    Math.max(0, d - 23) * 0.036
  );
};
const lane = (z: number) => 7.8 + 2.6 * sin(z * 0.257) + Math.min(0, z + 6) * 0.98;
export function meadow(tint = '#ffffff') {
  const m = model();
  // One continuous surface under the battle, lane, trees and distant farm.
  const point = (x: number, z: number): Vec => [x, slope(x, z), z];
  for (let x = -40; x < 40; x++)
    for (let z = -40; z < 40; z++)
      m.face(tint, point(x, z), point(x, z + 1), point(x + 1, z + 1), point(x + 1, z));
  return m;
}
export function sky() {
  const m = model();
  m.ell('#ffffff', 0, 0, 0, 83, 83, 83, 0, 0, 0, 36);
  return m;
}
export function horizon(software = false) {
  const m = model(),
    rng = createRng('mount-iwaki');
  // Irregular ridge lines and a split volcanic summit behind the orchard.
  for (let layer = 0; layer < 3; layer++) {
    const radius = 32 + layer * 10;
    const ridge = (i: number, h: number): Vec => {
      const a = (i * 2 * PI) / 480;
      const folds = sin(a * 19 + layer) * 0.53 + cos(a * 53) * 0.24 + sin(a * 85) * 0.16;
      const summit = Math.exp(-(((a - 3.13) / 0.235) ** 2)) * (1 + 0.11 * sin(a * 41));
      const peak =
        3.4 +
        2.2 * layer +
        2.21 * sin(a * 5 + layer) +
        1.8 * cos(a * 9 - layer) +
        folds +
        (layer === 2 ? 8.3 * summit : 0);
      const r = radius + (h - 1) * (layer === 2 ? 18 : 6) + folds * 1.7;
      return [sin(a) * r, -1 + (peak + 1) * h, cos(a) * r];
    };
    for (let i = 0; i < 480; i++)
      for (let j = 0; j < 8; j++) {
        const a = ridge(i, j / 8),
          b = ridge(i + 1, j / 8),
          c = ridge(i + 1, (j + 1) / 8),
          d = ridge(i, (j + 1) / 8);
        const color = ['#47845c', '#346973', '#506d91'][layer]!;
        m.face(color, a, b, c, d);
      }
  }
  for (let i = 0; i < (software ? 90 : 390); i++) {
    const a = rng.next() * PI * 2,
      r = 19 + rng.next() * 11,
      x = sin(a) * r,
      z = cos(a) * r,
      y = slope(x, z);
    const height = 1.28 + rng.next() * 2.28;
    const crown = rng.pick(['#236749', '#387e4a', '#43783a', '#488b4b']);
    m.ell(crown, x, y + 0.48, z, height * 0.41, height * 0.54, height * 0.41, 0, a, 0, 8);
    for (let j = 0; j < 3; j++) {
      const offset = a + j * 2.1;
      m.ell(
        crown,
        x + cos(offset) * height * 0.27,
        y + height * (0.36 + 0.32 * rng.next()),
        z + sin(offset) * height * 0.27,
        height * 0.255,
        height * 0.283,
        height * 0.251,
        0,
        offset,
        0,
        6,
      );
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
/** Split the main bough before the leaf mass, exposing a fork under each crown. */
export function bough(m: Model, color: string, base: Vec, tip: Vec, s: number, a: number) {
  const [x, y, z] = base;
  const elbow: Vec = [
    x + (tip[0] - x) * 0.64 + 0.18 * s * sin(a),
    y + (tip[1] - y) * 0.4,
    z + (tip[2] - z) * 0.64 - 0.18 * s * cos(a),
  ];
  m.rod(color, base, elbow, 0.154 * s, 0.105 * s, 6);
  m.rod(color, elbow, tip, 0.109 * s, 0.045 * s, 6);
  m.rod(
    color,
    elbow,
    [tip[0] - 0.59 * s * sin(a), tip[1] - 0.43 * s, tip[2] + 0.59 * s * cos(a)],
    0.078 * s,
    0.026 * s,
    5,
  );
}

export function orchard() {
  const m = model(),
    r = createRng('fuji-orchard'),
    rand = r.next;
  function tree(x: number, z: number, s: number) {
    const ground = slope(x, z);
    const y = 3.5 * s + ground;
    const fork: Vec = [x - 0.13 * s, ground + 1.29 * s, z + 0.08 * s];
    m.rod('#684130', [x, ground - 0.19, z], fork, 0.36 * s, 0.215 * s, 8);
    m.rod('#78503c', fork, [x + 0.23 * s, y, z], 0.228 * s, 0.084 * s, 7);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      m.rod(
        '#724733',
        [x, ground + 0.47 * s, z],
        [x + 0.66 * s * cos(a), ground - 0.05, z + 0.66 * s * sin(a)],
        0.175 * s,
        0.045 * s,
        5,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * PI * 2) / 7 + sin(x),
        reach = (0.84 + rand() * 0.8) * s;
      const b = x + reach * cos(a),
        d = z + reach * sin(a),
        h = y + rand() * 0.97 * s;
      bough(m, '#694232', fork, [b, h, d], s, a);
      for (let j = 0; j < 6; j++) {
        const t = a + j * 1.1,
          q = rand() * 0.42 + 0.64;
        const u = b + cos(t) * s * 0.75,
          v = d + sin(t) * s * 0.75,
          w = h + (rand() - 0.41) * s;
        const col = r.pick(['#518b30', '#589b3d', '#85ad2e', '#367d35', '#6aa73d']);
        m.ell(col, u, w, v, s * q, s * q * 0.76, s * q, 0, t, 0, 8);
        // Small leaf sprays break up the smooth crown's outline.
        for (let k = 0; k < 24; k++) {
          const ang = k * 2.4,
            dy = rand() * 2 - 1,
            wid = Math.sqrt(1 - dy * dy) * s * q;
          const px = u + wid * cos(ang),
            pz = v + wid * sin(ang),
            py = w + dy * s * q * 0.73;
          const l = s * (0.1 + 0.16 * rand());
          const shade = dy < -0.3 ? '#2f7536' : r.pick(['#99c64a', '#79b142', '#528e37', '#69a438']);
          m.face(
            shade,
            [px - l, py, pz],
            [px, py - l * 0.5, pz + l * 0.8],
            [px + l, py + l * 0.35, pz],
            [px, py + l * 0.63, pz - l * 0.4],
          );
        }
        if (j < 4) {
          const f = w - 0.83 * q * s;
          m.ell('#e83722', u, f, v, 0.16 * s, 0.169 * s, 0.16 * s, 0, t, 0, 9);
          m.ell('#76af31', u + 0.062 * s, f + 0.16 * s, v, 0.113 * s, 0.037 * s, 0.065 * s, 0, t, 0.42, 6);
        }
      }
    }
    m.ell('#609b33', x, y + 0.72 * s, z, 1.49 * s, 1.2 * s, 1.51 * s, 0, 0, 0, 10);
  }
  // Keep the fruit trees on the flanks. Leave the view down the valley open.
  for (const [x, z, s] of [
    [-8.5, -4.8, 1.4],
    [-12, 1.4, 1.2],
    [-14, -8, 1.1],
    [-18, -6, 1.05],
    [9, -10, 1.36],
    [14, -12.5, 1.15],
    [11, -2, 0.96],
    [-14, 8, 1.17],
    [-5.8, -19, 0.84],
    [17, -18, 0.84],
  ] as Vec[])
    tree(x, z, s);
  for (let i = 0; i < 14; i++) {
    const x = -7.7 - 0.56 * i,
      z = 3.5 - i * 1.8,
      y = slope(x, z);
    m.rod('#9b6239', [x, y - 0.03, z], [x, y + 1.06, z], 0.096, 0.08, 6);
    for (const h of [0.42, 0.84])
      m.rod('#c88a4a', [x, y + h, z], [x - 0.56, slope(x - 0.56, z - 1.8) + h, z - 1.8], 0.079, 0.079, 6);
  }
  const home = model();
  house(home, 0, 0);
  const start = m.vertices.length / 9;
  for (let i = 0; i < home.vertices.length; i += 9) {
    m.vertices.push(
      home.vertices[i]! - 11.3,
      home.vertices[i + 1]! + slope(-11.3, -21) - 0.21,
      home.vertices[i + 2]! - 21,
      ...home.vertices.slice(i + 3, i + 9),
    );
  }
  for (const i of home.indices) m.indices.push(start + i);
  for (let i = 0; i < 108; i++) {
    const x = rand() * 44 - 22,
      z = rand() * 33 - 24;
    if (Math.hypot(x, z) < 10 || Math.abs(x - lane(z)) < 1.9) continue;
    const size = 0.38 + rand() ** 2 * 1.33;
    const leaf = r.pick(['#468232', '#397d32', '#669a36']);
    for (let j = 0; j < 7; j++) {
      const u = x + 0.55 * size * cos(j * 2.4),
        v = z + 0.51 * size * sin(j * 2.4),
        w = size * (0.36 + rand() * 0.32);
      m.ell(j % 3 ? leaf : '#639e41', u, slope(u, v) + w * 0.16, v, w, w * 0.91, w, 0, j, 0, 8);
    }
  }
  return m;
}
export function grasses(lakeshore = false, software = false) {
  const m = model(),
    r = createRng('breeze'),
    rand = r.next;
  for (let i = 0; i < (software ? 1700 : 13600); i++) {
    const x = rand() * 35 - 17.5,
      z = rand() * 29 - 19;
    const patch = 0.55 * sin(x * 0.94 + z * 0.42) + 0.3 * cos(z * 1.25) + 0.21 * sin(2.85 * x - z);
    if (lakeshore && z < -6.4) continue;
    const pathDistance = lakeshore ? Infinity : Math.abs(x - lane(z));
    if (pathDistance < 0.94 + rand() * 0.42 || (patch < -0.57 && rand() < 0.58)) continue;
    const d = Math.min(
      Math.hypot(x - near[0], z - near[2]),
      Math.hypot(x - far[0], z - far[2]),
      Math.hypot(x - trainer[0], z - trainer[2]),
    );
    const h = (0.08 + rand() * 0.11 + Math.max(0, patch) * 0.25) * Math.min(1, 0.17 + d * 0.45);
    const y = (lakeshore ? 0 : slope(x, z)) - 0.024;
    const hue = r.pick(['#7eba43', '#93c94b', '#70ae3d', '#6cba52', '#6fb74d', '#9cca44']);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.051,
        width = (0.038 + rand() * 0.023) * (0.6 + h * 1.7);
      m.face(
        hue,
        [u - width, y, z],
        [u + width, y, z],
        [u + 0.04 + j * 0.054, y + h * (j ? 0.75 : 1), z - 0.07],
      );
    }
    if (i % 32 === 0 && d > 1.14 && patch > -0.48) {
      const c = r.pick(['#fffdeb', '#ffd137', '#fffcef', '#ffe06c', '#ffb0a7']);
      const top = y + h + 0.057;
      for (let j = 0; j < 5; j++) {
        const t = j * PI * 0.4;
        m.face(
          c,
          [x, top, z],
          [x + 0.085 * cos(t - 0.61), top + 0.031, z + 0.085 * sin(t - 0.61)],
          [x + 0.109 * cos(t), top + 0.041, z + 0.109 * sin(t)],
          [x + 0.085 * cos(t + 0.61), top + 0.031, z + 0.085 * sin(t + 0.61)],
        );
      }
      m.ell('#ffbf28', x, top + 0.025, z, 0.034, 0.026, 0.034, 0, 0, 0, 5);
    }
  }
  return m;
}
