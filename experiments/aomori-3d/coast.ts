import * as T from 'three';
import { glass, ivory, Model, sides, silver, slate } from './model';

const basalt = new T.DodecahedronGeometry(0.5);
const dome = new T.CylinderGeometry(0.073, 0.5, 1, 16);
const lanternRail = new T.TorusGeometry(0.434, 0.017, 5, 24);
const island = new T.CylinderGeometry(0.35, 0.5, 1, 10);
const green = 0x5e923a,
  red = 0xc73d22;

function cape(m: Model, w: number, h: number, d: number) {
  m.part(island, 0x696359, 0, h * 0.46, 0, w, h * 0.92, d);
  m.part(island, green, 0, h * 0.93, 0, w * 0.777, h * 0.14, d * 0.777);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      size = 0.4 + 0.17 * Math.cos(i * 1.4);
    m.part(
      basalt,
      i % 2 ? 0x867961 : 0x9f9377,
      Math.sin(a) * w * 0.417,
      h * 0.21,
      Math.cos(a) * d * 0.417,
      size,
      h * 0.62,
      size,
    ).rotation.y = a;
  }
}

function lighthouse(kind: 'tappi' | 'oma' | 'shiriya') {
  const m = new Model();
  const oma = kind === 'oma',
    tall = kind === 'shiriya';
  const x = oma ? -0.42 : 0,
    base = tall ? 0.16 : 0.46;
  if (tall) {
    m.post(0x8e8a7e, 0, 0.08, 0, 1.95, 0.16);
    m.post(0xc2bdac, 0, 0.157, 0, 1.77, 0.044);
  } else cape(m, 3, base, 1.97);
  const shaftHeight = tall ? 2.64 : oma ? 1.92 : 1.38;
  const rings = oma ? 4 : tall ? 14 : 1;
  const radius = (k: number) => 0.52 - (0.165 * k) / rings;
  for (let i = 0; i < rings; i++) {
    const h = shaftHeight / rings;
    const shaft = new T.CylinderGeometry(radius(i + 1), radius(i), h, 24);
    m.part(shaft, oma && i % 2 === 1 ? 0x252932 : i % 2 ? 0xeeeae1 : ivory, x, base + h * (i + 0.5), 0);
  }
  m.post(0xb9b9af, x, base + 0.06, 0, 1.1, 0.12);
  m.box(slate, x, base + 0.26, 0.501, 0.255, 0.43, 0.077);
  m.box(0x8ba4aa, x, base + 0.25, 0.547, 0.196, 0.372, 0.028);
  m.box(ivory, x, base + 0.5, 0.535, 0.4, 0.049, 0.17);
  for (let i = 1; i <= 3; i++) {
    const r = radius((i * rings) / 4);
    const side = i === 2 ? 0 : i === 1 ? 1 : -1;
    m.box(
      glass,
      x + r * side,
      base + (shaftHeight * i) / 4,
      side ? 0 : r,
      side ? 0.046 : 0.124,
      0.152,
      side ? 0.124 : 0.046,
    );
  }
  const top = base + shaftHeight;
  const metal = oma ? slate : 0x536470;
  m.post(silver, x, top, 0, 0.88, 0.135);
  m.post(ivory, x, top + 0.075, 0, 0.99, 0.07);
  m.post(slate, x, top + 0.14, 0, 0.618, 0.099);
  m.post(0xf9c65b, x, top + 0.344, 0, 0.494, 0.356);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.post(metal, x + Math.sin(a) * 0.435, top + 0.22, Math.cos(a) * 0.435, 0.025, 0.22);
    m.post(glass, x + Math.sin(a) * 0.253, top + 0.347, Math.cos(a) * 0.253, 0.035, 0.356);
  }
  m.part(lanternRail, metal, x, top + 0.33, 0).rotation.x = Math.PI / 2;
  m.post(metal, x, top + 0.543, 0, 0.652, 0.07);
  m.part(dome, oma ? slate : ivory, x, top + 0.67, 0, 0.641, 0.212, 0.641);
  m.post(metal, x, top + 0.835, 0, 0.047, 0.24);
  if (oma) {
    // The red Benten shrine shares the islet with the striped tower.
    m.box(red, 0.587, base + 0.24, 0.07, 0.555, 0.48, 0.493);
    m.box(0x542e21, 0.587, base + 0.196, 0.32, 0.24, 0.39, 0.025);
    for (const side of sides) {
      m.box(slate, 0.587 + side * 0.177, base + 0.528, 0.07, 0.46, 0.079, 0.72).rotation.z = -side * 0.48;
      m.post(red, 0.587 + side * 0.243, base + 0.3, 0.481, 0.051, 0.6);
    }
    m.box(red, 0.587, base + 0.539, 0.481, 0.674, 0.066, 0.056);
    m.box(slate, 0.587, base + 0.62, 0.481, 0.755, 0.062, 0.099);
  } else if (!tall) {
    m.box(ivory, 0.547, base + 0.244, -0.076, 0.807, 0.488, 0.764);
    m.box(0x677888, 0.547, base + 0.506, -0.076, 0.896, 0.078, 0.861);
    for (const a of [0.595, 0.806]) m.box(glass, a, base + 0.248, 0.311, 0.128, 0.159, 0.027);
  }
  return m;
}

const pavilionRoof = new T.CylinderGeometry(0.049, 0.5, 1, 6);
function bridge(tsuru: boolean) {
  const m = new Model();
  const spans = tsuru ? 3 : 1,
    length = tsuru ? 3 : 4,
    depth = tsuru ? 1.1 : 1.18;
  const timber = tsuru ? 0x96502b : 0x9e2517,
    rail = tsuru ? 0xde9750 : red;
  const rise = tsuru ? 0.41 : 0.85,
    pieces = tsuru ? 12 : 18;
  const level = (t: number) => 0.21 + 4 * rise * t * (1 - t);
  for (let arch = 0; arch < spans; arch++) {
    const start = (arch - spans / 2) * length;
    for (let i = 0; i <= pieces; i++) {
      const t = i / pieces,
        x = start + t * length,
        y = level(t);
      if (i < pieces) {
        const next = level((i + 1) / pieces);
        const angle = Math.atan2(next - y, length / pieces);
        m.box(
          i % 2 ? 0xd39152 : 0xe2a85f,
          x + length / (2 * pieces),
          (y + next) / 2,
          0,
          Math.hypot(length / pieces, next - y) + 0.004,
          0.094,
          depth,
        ).rotation.z = angle;
        for (const side of sides) {
          const z = side * (depth * 0.5 - 0.049);
          for (const offset of [-0.097, 0.204, 0.368])
            m.beam(
              offset < 0 ? timber : rail,
              [x, y + offset, z],
              [x + length / pieces, next + offset, z],
              offset < 0 ? 0.15 : 0.063,
              0.072,
            );
        }
      }
      if (i % 2 !== 0 || (arch > 0 && i === 0)) continue;
      for (const side of sides) {
        const z = side * (depth * 0.5 - 0.049);
        m.box(timber, x, y + 0.175, z, 0.078, 0.56, 0.076);
        m.box(tsuru ? slate : 0x583831, x, y + 0.469, z, 0.09, 0.058, 0.091);
        if (tsuru || i === 0 || i === pieces) m.post(0x78472c, x, y / 2, side * depth * 0.355, 0.117, y);
      }
    }
    if (tsuru && arch < 2) {
      const x = start + length;
      m.post(0x93522b, x, 0.19, 0, 1.67, 0.18);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * i) / 3;
        m.post(0xb56f40, x + 0.675 * Math.sin(a), 0.709, 0.675 * Math.cos(a), 0.078, 0.97);
      }
      m.part(pavilionRoof, 0x2b645c, x, 1.343, 0, 1.96, 0.511, 1.96);
      m.post(0x69462d, x, 1.657, 0, 0.099, 0.193);
    }
  }
  if (tsuru) m.userData.minimumScaleY = 0.48;
  return m.bridgeEnds((spans * length) / 2, 0.257, depth);
}

function stoneLookout() {
  const m = new Model();
  cape(m, 3.36, 0.63, 3.15);
  m.post(0x776f60, 0, 0.687, 0, 2.29, 0.195);
  m.post(0xd7baa0, 0, 0.799, 0, 2.117, 0.038);
  // Staggered masonry with an open entrance facing the approach steps.
  for (let row = 0; row < 4; row++) {
    for (let j = 2; j <= 18; j++) {
      const a = ((j + ((row % 2) - 0.5) * 0.44) * Math.PI) / 10;
      const tint = row === 3 ? 0xc5bba6 : [0x938e87, 0x80786f, 0xa39b8c][(j + row) % 3]!;
      m.box(
        tint,
        Math.sin(a) * 1.045,
        0.88 + row * 0.151,
        Math.cos(a) * 1.045,
        0.324,
        0.145,
        row === 3 ? 0.281 : 0.23,
      ).rotation.y = a;
    }
  }
  for (let k = 0; k < 6; k++) {
    const h = 0.82 - 0.134 * k;
    m.box(0xbaac99, 0, h / 2, 0.934 + 0.143 * k, 0.784, h, 0.16);
  }
  m.post(slate, 0, 1.01, 0, 0.088, 0.395);
  m.post(0xc6a06b, 0, 1.225, 0, 0.51, 0.065);
  return m;
}

function summit() {
  const m = new Model();
  const peak = new T.CylinderGeometry(0.13, 0.5, 1, 9);
  m.part(peak, 0x3b7349, -0.364, 0.99, -0.13, 3.44, 1.98, 2.88);
  m.part(peak, 0x668a36, 0.942, 0.795, 0.066, 2.339, 1.59, 2.333);
  m.part(peak, 0x82a948, -0.321, 0.478, 0.45, 3.697, 0.956, 2.019);
  m.box(0x9d9a92, -0.365, 1.994, -0.1, 1.613, 0.128, 1.119);
  m.box(0xc3c1b3, -0.387, 2.221, -0.1, 1.289, 0.39, 0.868);
  m.box(glass, -0.387, 2.503, -0.1, 1.349, 0.29, 0.895);
  for (let i = -3; i <= 3; i++) m.box(ivory, -0.387 + i * 0.21, 2.509, -0.1, 0.026, 0.303, 0.929);
  m.box(0xe4dcce, -0.387, 2.678, -0.1, 1.491, 0.104, 1.051);
  m.post(slate, 0.346, 2.408, 0.373, 0.073, 0.821);
  for (let k = 0; k < 15; k++) {
    const a = k * 0.45;
    const x = 0.346 + 0.178 * Math.cos(a),
      z = 0.373 + 0.178 * Math.sin(a),
      y = 2.08 + k * 0.047;
    m.box(silver, x, y, z, 0.335, 0.038, 0.117).rotation.y = -a;
    m.post(slate, x + 0.129 * Math.cos(a), y + 0.098, z + 0.129 * Math.sin(a), 0.026, 0.211);
  }
  return m;
}

function stairRoad() {
  const m = new Model();
  for (let i = 0; i < 14; i++) {
    const y = 0.146 * (i + 1),
      z = 1.34 - 0.206 * i;
    m.box(0x8a8580, 0, y / 2, z, 1.16, y, 0.214);
    m.box(0xd1ccc2, 0, y - 0.014, z + 0.019, 1.19, 0.042, 0.208);
    for (const side of sides) {
      if (i % 3 === 0) m.post(silver, 0.567 * side, y + 0.197, z, 0.047, 0.414);
      const h = Math.max(0.12, y + 0.201 * Math.sin(i * 1.55 + side));
      m.part(basalt, i % 2 ? 0x598d41 : 0x769f43, side * 0.995, h * 0.49, z, 1.06, h * 1.08, 0.81);
    }
  }
  for (const side of sides) m.beam(ivory, [0.566 * side, 0.541, 1.39], [0.566 * side, 2.457, -1.361], 0.058);
  m.post(silver, -0.93, 0.938, 1.345, 0.078, 1.876);
  const sign = new T.CylinderGeometry(0.5, 0.5, 1, 3);
  for (const [depth, c, size] of [
    [1.382, ivory, 1.15],
    [1.415, 0x1256a7, 1.047],
  ] as const) {
    m.part(sign, c, -0.93, 1.657, depth, size, 0.053, size).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 3; i++) {
    const x = -1.087 + i * 0.153;
    for (const y of [1.647, 1.736, 1.825]) m.box(ivory, x, y, 1.448, 0.112, 0.025, 0.012);
    m.box(ivory, x + 0.05, 1.736, 1.448, 0.025, 0.19, 0.012);
    if (i === 2) m.box(ivory, x - 0.05, 1.779, 1.448, 0.025, 0.103, 0.012);
  }
  return m;
}

export function coast(id: string) {
  switch (id) {
    case 'aomori-tappi-light':
      return lighthouse('tappi');
    case 'aomori-shiriyazaki':
      return lighthouse('shiriya');
    case 'aomori-oma-lighthouse':
      return lighthouse('oma');
    case 'aomori-tsuru-bridge':
      return bridge(true);
    case 'aomori-osore-taikobashi':
      return bridge(false);
    case 'aomori-ashigezaki':
      return stoneLookout();
    case 'aomori-kamafuse':
      return summit();
    case 'aomori-route339-stairs':
      return stairRoad();
  }
}
