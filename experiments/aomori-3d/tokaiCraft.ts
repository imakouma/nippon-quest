import { ConeGeometry, DodecahedronGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const rock = new DodecahedronGeometry(0.5);
const pipe = new TorusGeometry(0.5, 0.096, 6, 14);
const ear = new ConeGeometry(0.5, 1, 4);
const timber = 0x62371f,
  cedar = 0xe2b476;

export function potteryRoad(kind: 'bank' | 'kiln' | 'seto') {
  const m = new Model();
  const kiln = kind === 'kiln',
    seto = kind === 'seto';
  for (let i = 0; i < 6; i++) {
    const x = i * 0.683 - 1.708,
      h = 0.338 + i * (kiln ? 0.229 : 0.153);
    m.box(0x997956, x, h / 2, 0, 0.687, h, 2.341);
    m.box(0xc5aa7d, x, h + 0.035, 0.71, 0.674, 0.075, 0.927);
    if (kiln) {
      m.box(0xa65c3a, x, h + 0.403, -0.408, 0.689, 0.777, 1.412);
      m.box(0x422b26, x, h + 0.249, 0.323, 0.323, 0.367, 0.083);
      m.box(slate, x, h + 0.819, -0.408, 0.737, 0.117, 1.488);
      if (i > 3) m.post(0x743f2a, x, 2.523, -0.782, 0.229, 1.174);
    } else {
      m.box(0x66513c, x, h + 0.573, -0.569, 0.696, 1.295, 1.149);
      for (let j = 0; j < 2; j++) {
        const c = seto ? 0xc3965a : j ? 0x914227 : 0xb56542,
          y = h + 0.306 + j * 0.552;
        m.post(c, x, y, -0.39, 0.583, 1.166).rotation.x = Math.PI / 2;
        m.post(0x422523, x, y, 0.207, 0.46, 0.033).rotation.x = Math.PI / 2;
        m.part(pipe, c, x, y, 0.233, 0.497, 0.497, 0.827);
      }
    }
  }
  return m;
}

export function maneki() {
  const m = new Model();
  m.box(0x756956, 0, 0.182, 0, 3.843, 0.365, 1.663);
  m.oval(ivory, 0.099, 1.441, 0, 2.616, 2.233, 1.921);
  m.oval(0xc17b41, -0.559, 2.168, 0.187, 1.087, 0.772, 1.054);
  for (const s of sides) {
    m.part(ear, ivory, s * 0.854, 2.395, -0.071, 1.261, 1.219, 1.254).rotation.z = -s * 0.251;
    m.part(ear, 0xe88875, s * 0.855, 2.439, 0.29, 0.819, 0.86, 0.464).rotation.z = -s * 0.251;
    m.oval(0x322421, s * 0.522, 1.603, 0.883, 0.38, 0.297, 0.145);
    m.oval(0xf9d64e, s * 0.522, 1.61, 0.935, 0.238, 0.23, 0.105);
    m.oval(0x272629, s * 0.521, 1.619, 0.981, 0.102, 0.192, 0.056);
    for (let i = -1; i <= 1; i++)
      m.beam(timber, [s * 0.584, 1.177 + i * 0.071, 0.869], [s * 1.164, 1.178 + i * 0.246, 0.753], 0.056);
  }
  m.oval(0xad463d, 0, 1.222, 0.974, 0.283, 0.178, 0.128);
  m.oval(0xc9392a, 0, 0.593, 0, 1.993, 0.414, 1.372);
  m.oval(0xfcc344, 0, 0.496, 0.718, 0.379, 0.384, 0.331);
  m.oval(ivory, -1.28, 1.147, 0.499, 0.696, 1.689, 0.715);
  for (let i = 0; i < 3; i++) m.oval(ivory, -1.494 + i * 0.207, 1.864, 0.691, 0.278, 0.473, 0.369);
  return m;
}

export function ukai() {
  const m = new Model();
  m.oval(0x277981, 0, 0.103, 0, 5.226, 0.232, 2.401);
  m.deck(
    0x874221,
    [
      [-2.315, 0],
      [-1.666, -0.519],
      [1.663, -0.519],
      [2.264, 0],
      [1.68, 0.519],
      [-1.69, 0.519],
    ],
    0.2,
    0.368,
  );
  for (const s of sides) {
    m.box(cedar, 0, 0.577, s * 0.489, 3.358, 0.087, 0.087);
    m.beam(cedar, [1.65, 0.545, 0.484 * s], [2.261, 0.749, 0], 0.112);
    m.beam(cedar, [-1.65, 0.545, 0.484 * s], [-2.261, 0.773, 0], 0.112);
  }
  for (const x of [-1.16, -0.464, 0.231, 0.941]) m.box(0xbb8245, x, 0.604, 0, 0.205, 0.091, 0.938);
  m.beam(timber, [-1.21, 0.463, 0], [-2.025, 2.316, 0], 0.13);
  m.post(slate, -2.026, 1.832, 0, 0.034, 0.961);
  m.oval(0x453328, -2.026, 1.332, 0, 0.627, 0.47, 0.597);
  for (let i = -1; i <= 1; i++)
    m.part(ear, i ? 0xfe722a : 0xfce05b, -2.026 + i * 0.154, 1.728, 0, 0.358, i ? 0.544 : 0.923, 0.395);
  for (let i = 0; i < 3; i++) {
    const x = -1.48 + i * 1.173;
    m.oval(slate, x, 0.252, 0.88, 0.467, 0.214, 0.224);
    m.beam(slate, [x - 0.189, 0.262, 0.891], [x - 0.241, 0.565, 0.891], 0.092);
    m.oval(slate, x - 0.241, 0.55, 0.88, 0.207, 0.175, 0.169);
    m.box(0xeea02f, x - 0.361, 0.544, 0.88, 0.159, 0.053, 0.08);
  }
  return m;
}

export function uji() {
  const m = new Model();
  m.oval(0x479eac, 0, 0.085, 0, 5.956, 0.161, 2.645);
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.257,
      y = 0.912 - 0.336 * (i / 9) ** 2;
    m.box(cedar, x, y, 0, 0.274, 0.119, 1.179).rotation.z = -0.031 * i;
    for (const s of sides) {
      if (i % 3 === 0) {
        m.post(timber, x, y / 2, s * 0.436, 0.138, y);
        m.post(0xd2a063, x, y + 0.273, s * 0.559, 0.089, 0.587);
        m.oval(slate, x, y + 0.59, s * 0.559, 0.139, 0.168, 0.139);
      }
      for (const h of [0.176, 0.395])
        m.box(0xb2753d, x, y + h, s * 0.55, 0.267, 0.069, 0.081).rotation.z = -0.031 * i;
    }
  }
  for (const s of sides) {
    for (const t of sides) m.post(0xa76c37, s * 2.331, 1.477, t * 0.52, 0.12, 1.949);
    for (const y of [2.044, 2.326]) m.box(cedar, s * 2.331, y, 0, 0.139, 0.125, y > 2.1 ? 1.872 : 1.524);
  }
  return m.bridgeEnds(2.43, 0.61, 1.179);
}

export function marriageRocks() {
  const m = new Model();
  m.oval(0x357fad, 0, 0.106, 0, 4.956, 0.216, 2.509);
  for (const [x, h, w] of [
    [-1.136, 2.189, 2.019],
    [1.298, 1.172, 1.226],
  ] as const) {
    m.part(rock, 0x605848, x, h * 0.411, 0, w, h, w * 0.812).rotation.z = -0.145;
    m.part(rock, 0x877e68, x + 0.103, h * 0.777, 0, w * 0.597, h * 0.684, w * 0.561);
    for (let i = 0; i < 5; i++)
      m.oval(
        0xbde7d9,
        x + Math.sin(i * 1.256) * w * 0.416,
        0.209,
        Math.cos(i * 1.256) * w * 0.34,
        0.361,
        0.104,
        0.362,
      );
  }
  for (const s of sides) m.post(timber, -1.046 + s * 0.178, 2.488, 0, 0.054, 0.418);
  for (const h of [2.598, 2.733]) m.box(timber, -1.046, h, 0, 0.667, 0.057, 0.082);
  const point = (i: number): [number, number, number] => [
    -1.026 + i * 0.302,
    2.313 - i * 0.141 - 0.571 * Math.sin((i * Math.PI) / 8),
    0.169,
  ];
  for (let i = 0; i < 8; i++) {
    m.beam(0xf0c475, point(i), point(i + 1), 0.104);
    const [x, y, z] = point(i);
    if (i % 2 === 1) m.box(ivory, x, y - 0.159, z, 0.098, 0.233, 0.062).rotation.z = -0.26;
  }
  return m;
}

export function coaster() {
  const m = new Model();
  m.oval(0x96b163, 0, 0.094, 0, 5.832, 0.176, 2.83);
  const track = (i: number, s: number): [number, number, number] => [
    i * 0.221 - 2.652,
    0.496 + 2.437 * Math.exp(-((i - 7) ** 2) / 16) + 1.39 * Math.exp(-((i - 18) ** 2) / 8),
    s * 0.312,
  ];
  for (let i = 0; i <= 24; i++)
    for (const s of sides) {
      const p = track(i, s);
      if (i % 2 === 0) m.beam(ivory, [p[0], 0.123, s * 0.812], p, 0.074);
      if (i < 24) m.beam(0xd43329, p, track(i + 1, s), 0.093);
      if (s === 1) m.box(0xee693e, p[0], p[1], 0, 0.081, 0.075, 0.731);
    }
  for (let i = 10; i <= 12; i++) {
    const [x, y] = track(i, 1);
    m.box(glass, x, y + 0.168, 0, 0.23, 0.272, 0.493).rotation.z = -0.657;
  }
  return m;
}

export function terraces() {
  const m = new Model();
  for (let i = 0; i < 7; i++) {
    const y = 0.221 * (i + 1),
      z = 1.205 - i * 0.384,
      x = 0.412 * Math.sin(i * 0.764),
      w = 5.176 - i * 0.376;
    m.oval(0x936a41, x, y * 0.48, z - 0.247, w, y + 0.318, 1.717);
    m.oval(0xb9c945, x, y + 0.103, z - 0.171, w - 0.32, 0.187, 1.283);
    for (let j = 0; j < 3; j++) {
      const col = x + (j - 1) * w * 0.27;
      m.oval(
        [0x70b773, 0x65a995, 0x95c55c][(i + j) % 3]!,
        col,
        y + 0.193,
        z - 0.054,
        w * 0.272,
        0.071,
        0.515,
      );
      for (let n = -2; n <= 2; n++)
        m.oval(0xb9d750, col + w * 0.05 * n, y + 0.229, z + 0.022, 0.071, 0.127, 0.083);
    }
  }
  return m;
}
