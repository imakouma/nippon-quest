import { CylinderGeometry, SphereGeometry, DodecahedronGeometry } from 'three';
import { Model, ivory, glass, silver, slate, sides } from './model';

const disc = new CylinderGeometry(0.5, 0.5, 1, 32);
const hip = new CylinderGeometry(0.185, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const boulder = new DodecahedronGeometry(0.5);
const globe = new SphereGeometry(0.5, 14, 8, 0, 2 * Math.PI, 0, Math.PI / 2);
const timber = 0x914324;
const pale = 0xe5c286;
const stone = 0xada995;
const water = 0x3dabb2;

// Each hollow pier fans out at both ends, like the cords on a hand drum.
export function drumGate() {
  const m = new Model();
  for (const s of sides) {
    const x = s * 1.41;
    m.post(0x696054, x, 0.088, 0, 1.02, 0.176);
    m.post(0xb15a2b, x, 0.21, 0, 0.97, 0.118);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const point = (theta: number, y: number, r: number): [number, number, number] => [
        x + r * Math.cos(theta),
        y,
        r * Math.sin(theta),
      ];
      const mid = point(a + s * 0.59, 1.49, 0.324);
      const c = i % 2 ? 0x9e4524 : 0xbe602e;
      m.beam(c, point(a, 0.225, 0.42), mid, 0.114);
      m.beam(c, mid, point(a + s * 1.18, 2.835, 0.547), 0.121);
    }
    for (const y of [0.36, 1.514, 2.62]) m.post(0x653121, x, y, 0, y === 1.514 ? 0.762 : 1.033, 0.085);
    for (let i = -5; i < 6; i++) {
      const z = i * 0.163;
      m.beam(i % 2 ? timber : 0xbc5927, [0, 2.75, z], [s * 2.48, 3.303, z], 0.151, 0.125);
    }
    for (const z of [-0.918, 0.918]) {
      m.beam(timber, [0, 2.69, z], [s * 2.5, 3.25, z], 0.218, 0.118);
      m.beam(pale, [0, 2.827, z], [s * 2.5, 3.385, z], 0.061, 0.14);
      m.beam(0x703329, [0, 2.9, z], [s * 2.54, 3.464, z], 0.091, 0.168);
    }
    for (let i = 0; i <= 8; i++)
      m.box(0x763923, s * (i + 0.5) * 0.263, 2.662 + (i + 0.5) * 0.0585, 0, 0.085, 0.167, 1.992);
  }
  return m;
}

export function stationDome() {
  const m = new Model();
  m.box(0xa6977c, 0, 0.069, 0, 5.16, 0.138, 2.74);
  // Barrel vault made of individually framed glass panels. The lower concourse stays open.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 12;
    const x = Math.cos(a) * 2.42,
      y = 0.716 + Math.sin(a) * 1.537;
    const length = 2 * Math.sin(Math.PI / 24) * Math.hypot(2.42 * Math.sin(a), 1.537 * Math.cos(a));
    const slope = Math.atan2(-1.537 * Math.cos(a), 2.42 * Math.sin(a));
    m.box(i % 2 ? 0x72acbb : 0x90bec7, x, y, 0, length + 0.014, 0.076, 2.51).rotation.z = slope;
    for (const z of [-1.26, -0.63, 0, 0.63, 1.26])
      m.box(ivory, x, y + 0.043, z, length + 0.019, 0.093, 0.064).rotation.z = slope;
    const edge = (i * Math.PI) / 12;
    m.box(silver, 2.45 * Math.cos(edge), 0.771 + 1.537 * Math.sin(edge), 0, 0.046, 0.055, 2.56);
  }
  for (const s of sides) {
    for (const z of [-1.25, 0, 1.25]) {
      m.box(slate, 2.401 * s, 0.431, z, 0.147, 0.744, 0.151);
      m.beam(ivory, [2.4 * s, 0.133, z], [1.994 * s, 1.588, z], 0.108);
      m.beam(ivory, [2.4 * s, 0.133, z], [1.364 * s, 1.981, z], 0.073);
    }
    m.box(0x7a5644, 1.355 * s, 0.241, 0.45, 0.87, 0.246, 0.39);
  }
  return m;
}

export function dreamMuseum() {
  const m = new Model();
  m.part(disc, 0x7fb84f, 0, 0.055, 0, 5.03, 0.113, 4.17);
  m.part(disc, 0x72afb9, 0, 0.55, 0, 4.42, 0.87, 3.654);
  m.part(disc, ivory, 0, 1.034, 0, 4.482, 0.119, 3.724);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    m.post(ivory, Math.sin(a) * 2.193, 0.559, Math.cos(a) * 1.813, 0.049, 0.878);
  }
  for (const [x, z, w, h, d] of [
    [-0.92, -0.316, 1.201, 0.54, 0.973],
    [0.58, -0.552, 1.023, 0.36, 0.56],
    [0.36, 0.61, 1.21, 0.245, 1.165],
    [-0.892, 0.682, 0.525, 0.277, 0.71],
  ] as const) {
    m.box(0xeaede5, x, 1.05 + h / 2, z, w, h, d);
    m.box(0xc5dde1, x, 1.054 + h, z, w * 0.79, 0.018, d * 0.72);
  }
  m.box(glass, 0, 0.522, 1.817, 0.628, 0.783, 0.067);
  m.box(ivory, 0, 0.957, 1.911, 0.857, 0.074, 0.327);
  return m;
}

export function teaGarden(kind: 'lantern' | 'pine' | 'spray' | 'iris' | 'swan' | 'pavilion') {
  const m = new Model();
  m.oval(water, 0, 0.081, 0, 4.05, 0.184, 2.407);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.424 - 0.67;
    const x = Math.cos(a) * 1.801,
      z = -Math.sin(a) * 0.99;
    m.part(
      boulder,
      i % 3 === 0 ? 0x776b5b : 0x8b8c7a,
      x,
      0.191,
      z,
      0.622,
      0.45 + 0.16 * Math.sin(i * 4),
      0.478,
    );
    m.oval(i % 2 ? 0x5e9944 : 0x327141, x, 0.476, z, 0.719, 0.527, 0.631);
  }
  for (let i = 0; i < 8; i++)
    m.oval(0x91d4c9, 1.23 * Math.sin(i * 1.75), 0.173, 0.08 + 0.75 * Math.cos(i), 0.35, 0.024, 0.069);
  if (kind === 'lantern') {
    // Kotoji stands on one bank stone and one immersed leg.
    m.part(boulder, 0x827d6a, -0.771, 0.29, 0.16, 0.826, 0.553, 0.691);
    for (const s of sides) {
      m.beam(stone, [s * 0.759, s === 1 ? 0.094 : 0.439, 0.114], [s * 0.329, 1.124, 0.114], 0.234, 0.29);
      m.box(0x424746, s * 0.266, 1.524, 0.124, 0.051, 0.578, 0.549);
      for (const z of sides) m.box(stone, s * 0.279, 1.528, 0.109 + z * 0.275, 0.075, 0.588, 0.086);
    }
    m.box(0xffe3a8, 0, 1.51, 0.115, 0.511, 0.494, 0.497);
    m.box(stone, 0, 1.171, 0.095, 1.13, 0.203, 0.924);
    m.part(hip, stone, 0, 1.984, 0.119, 1.52, 0.463, 1.393);
    m.post(0x8d897a, 0, 2.216, 0.112, 0.471, 0.11);
    m.oval(stone, 0, 2.391, 0.11, 0.304, 0.395, 0.304);
  } else if (kind === 'pine') {
    m.oval(0x619c48, 0, 0.221, 0.073, 3.46, 0.51, 1.277);
    m.post(0x684633, 0, 1.131, 0.04, 0.264, 1.879);
    m.post(0xb79251, 0, 1.658, 0.037, 0.076, 2.829);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4;
      const x = 1.353 * Math.cos(a),
        z = 0.619 * Math.sin(a);
      const y = 1.082 + 0.193 * Math.sin(a * 2.655);
      m.beam(0x805632, [0, 0.721, 0], [x, y, z], 0.092);
      m.oval(i % 2 ? 0x236141 : 0x388449, x, y, z, 0.963, 0.451, 0.732);
      m.beam(0xefca84, [x * 1.235, y, z * 1.267], [0, 3.025, 0.037], 0.023);
    }
    for (let i = 0; i < 4; i++)
      m.oval(
        i % 2 ? 0x377c3f : 0x285b37,
        0.276 * Math.sin(i),
        1.573 + i * 0.167,
        0,
        1.88 - i * 0.365,
        0.408,
        0.998 - i * 0.12,
      );
  } else if (kind === 'spray') {
    m.part(boulder, stone, 0, 0.23, 0.072, 0.63, 0.39, 0.581);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const x = 0.493 * Math.cos(a),
        z = 0.071 + 0.394 * Math.sin(a);
      m.beam(0xc2f1f9, [0, 0.31, 0.07], [x * 0.25, 1.968, 0.071 + (z - 0.071) * 0.25], 0.052);
      m.oval(ivory, x * 0.51, 1.92 + 0.208 * Math.sin(i), z * 0.518, 0.082, 0.154, 0.077);
      m.oval(0x9aeafa, x, 1.231 + 0.279 * Math.cos(i), z, 0.073, 0.179, 0.085);
    }
  } else if (kind === 'swan') {
    for (const s of sides) {
      const x = s * 0.743;
      m.oval(ivory, x, 0.302, s * 0.327, 0.833, 0.37, 0.522);
      m.beam(ivory, [x - 0.232, 0.367, s * 0.327], [x - 0.265, 0.766, s * 0.327], 0.135);
      m.oval(ivory, x - 0.291, 0.782, s * 0.327, 0.267, 0.212, 0.171);
      m.box(0xf2a833, x - 0.433, 0.775, s * 0.327, 0.153, 0.064, 0.091);
    }
  } else if (kind === 'pavilion') {
    for (const s of sides) for (const z of sides) m.post(0x704724, s * 0.4, 0.6, z * 0.27, 0.095, 0.86);
    m.box(0xc6925a, 0, 0.462, 0, 1.31, 0.142, 1);
    m.part(hip, slate, 0, 1.237, 0, 1.704, 0.547, 1.56);
  } else {
    for (let j = 0; j < 7; j++) {
      const x = 1.247 * Math.sin(j * 1.68),
        z = 0.45 + 0.411 * Math.cos(j);
      m.oval(0x518e44, x, 0.192, z, 0.467, 0.111, 0.347);
      for (const s of sides)
        m.part(globe, j % 2 ? 0x9177b9 : 0xf8dd72, x + 0.071 * s, 0.262, z, 0.232, 0.274, 0.278);
    }
  }
  return m;
}
