import { CylinderGeometry, SphereGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';
import { keep, gate } from './fujiTemples';
import { monument } from './tokyoBaySites';

const cap = new CylinderGeometry(0.098, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const roof = new CylinderGeometry(0.207, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const dome = new SphereGeometry(0.5, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2);
const dark = 0x352723,
  wood = 0x744727;
export function wakayamaCastle() {
  const m = new Model();
  const main = keep('kakegawa');
  main.position.set(-0.685, 0, -0.083);
  m.add(main);
  const annex = keep('ueda');
  annex.name = 'annex';
  annex.scale.setScalar(0.735);
  annex.position.set(1.824, 0, -0.334);
  m.add(annex);
  m.box(0x8c8170, 1.654, 0.292, 0.832, 2.209, 0.584, 1.134);
  m.box(ivory, 1.654, 0.869, 0.832, 2.096, 0.57, 0.957);
  m.part(roof, slate, 1.654, 1.291, 0.832, 2.391, 0.363, 1.254);
  for (let i = 0; i < 5; i++) m.box(0x322c2a, 0.936 + 0.368 * i, 0.924, 1.314, 0.137, 0.222, 0.033);
  return m;
}
export function castleGate() {
  const m = gate('iron');
  m.box(ivory, 0, 2.013, 0, 4.379, 0.724, 1.976);
  for (const s of sides) {
    m.box(dark, 0, 1.787, s * 0.989, 4.413, 0.337, 0.071);
    m.box(slate, 0, 2.512, s * 0.57, 4.983, 0.266, 1.517).rotation.x = s * 0.496;
    for (let j = -3; j <= 3; j++) m.box(dark, j * 0.566, 2.117, s * 0.991, 0.147, 0.231, 0.041);
  }
  m.box(slate, 0, 2.923, 0, 5.119, 0.133, 0.164);
  return m;
}

export function bronzeBuddha() {
  const m = monument('buddha');
  const bronze = 0x3a6651;
  for (let i = 0; i < 19; i++) {
    const a = (i * Math.PI) / 18;
    m.oval(
      0xc29447,
      1.421 * Math.cos(a),
      1.991 + 1.662 * Math.sin(a),
      -0.616,
      0.286,
      0.372,
      0.098,
    ).rotation.z = a - Math.PI / 2;
  }
  m.oval(bronze, -0.942, 1.978, 0.751, 0.483, 0.761, 0.348);
  for (let i = 0; i < 4; i++)
    m.oval(bronze, -1.114 + 0.118 * i, 2.358, 0.766, 0.144, 0.457 - 0.029 * i, 0.206);
  m.oval(0xffca52, 0, 2.869, 0.794, 0.11, 0.11, 0.054);
  return m;
}

export function lanterns(pillar = false) {
  const m = new Model();
  m.box(0xa39d81, 0, 0.066, 0, pillar ? 1.272 : 3.481, 0.132, 2.264);
  if (pillar) {
    m.post(0x7c7670, 0, 1.007, 0, 0.479, 2.012);
    m.box(0x8e897e, 0, 1.052, 0.122, 0.36, 1.891, 0.254);
    m.box(0x706b61, 0, 0.254, 0, 0.871, 0.243, 0.814);
    for (let i = 0; i < 5; i++) m.box(0x504d44, 0, 0.619 + i * 0.207, 0.251, 0.087, 0.128, 0.023);
    for (const s of sides) m.oval(0x788143, s * 0.348, 0.196, -0.31, 0.47, 0.227, 0.512);
    for (let i = 0; i < 4; i++) {
      const w = 0.974 - i * 0.129;
      m.part(cap, 0x828175, 0, 2.023 + i * 0.221, 0, w, 0.29, w);
    }
    m.oval(0x969284, 0, 2.962, 0, 0.189, 0.326, 0.189);
  } else
    for (const s of sides)
      for (let i = -1; i <= 1; i++) {
        const x = 1.113 * s,
          z = i * 0.816;
        m.box(0x8a8780, x, 0.194, z, 0.604, 0.175, 0.603);
        m.post(0x928c81, x, 0.569, z, 0.183, 0.661);
        m.box(0x686860, x, 0.864, z, 0.49, 0.122, 0.503);
        m.box(0xead382, x, 1.091, z, 0.356, 0.361, 0.355);
        for (const q of sides)
          for (const t of sides) m.box(0x766f64, x + q * 0.179, 1.099, z + t * 0.179, 0.068, 0.391, 0.069);
        m.part(cap, 0x686f61, x, 1.388, z, 0.692, 0.366, 0.702);
        m.oval(0x967f65, x, 1.647, z, 0.173, 0.224, 0.172);
      }
  return m;
}

export function machiya() {
  const m = new Model();
  m.box(0x8b8068, 0, 0.08, 0, 3.728, 0.16, 2.22);
  m.box(0xc99563, 0, 1.036, 0, 3.342, 1.798, 1.763);
  for (const s of sides) {
    m.box(slate, 0, 2.301, s * 0.59, 3.941, 0.203, 1.485).rotation.x = s * 0.489;
    m.box(wood, 0, 1.537, s * 0.903, 3.443, 0.706, 0.11);
    m.box(slate, 0, 1.225, s * 1.022, 3.719, 0.144, 0.669).rotation.x = 0.217 * s;
    m.box(dark, 0, 0.651, s * 0.91, 3.287, 0.912, 0.145);
    for (let i = -9; i <= 9; i++) m.box(0x9d693e, i * 0.173, 0.647, s * 0.995, 0.054, 0.923, 0.038);
    for (let i = -3; i <= 3; i++) m.box(0xceb294, 0.41 * i, 1.569, s * 0.971, 0.346, 0.418, 0.046);
  }
  m.box(slate, 0, 2.664, 0, 3.987, 0.14, 0.171);
  for (let i = -1; i <= 1; i++) m.box(0x243e52, i * 0.278 - 0.85, 0.947, 1.067, 0.269, 0.548, 0.064);
  m.oval(0xcf3927, 0.998, 0.858, 1.139, 0.316, 0.474, 0.316);
  return m;
}

export function tiger() {
  const m = new Model();
  const fur = 0xf2b739;
  m.box(0xb82f1c, 0, 0.111, 0, 3.616, 0.222, 1.733);
  m.oval(fur, -0.426, 0.811, 0, 2.314, 1.347, 1.043);
  m.oval(fur, 0.928, 1.23, 0.122, 1.363, 1.416, 1.201);
  for (const s of sides) {
    m.oval(fur, 0.916 + 0.5 * s, 1.764, 0.087, 0.441, 0.486, 0.391);
    m.oval(dark, 0.958 + 0.298 * s, 1.399, 0.65, 0.21, 0.215, 0.114);
    m.oval(ivory, 0.965 + 0.176 * s, 1.037, 0.701, 0.478, 0.324, 0.332);
    for (let i = 0; i < 4; i++)
      m.oval(dark, -1.125 + i * 0.413, 1.031, s * 0.464, 0.149, 0.672, 0.138).rotation.z = 0.275;
    m.oval(fur, -0.413 + 0.814 * s, 0.388, 0.394, 0.491, 0.406, 0.59);
  }
  m.oval(dark, 0.952, 1.175, 0.886, 0.29, 0.167, 0.137);
  m.beam(fur, [-1.317, 0.801, 0], [-1.76, 1.559, 0], 0.143);
  m.oval(dark, -1.77, 1.57, 0, 0.198, 0.221, 0.188);
  return m;
}

export function battery() {
  const m = new Model();
  m.box(0x9d5937, 0, 0.855, 0, 4.636, 1.71, 1.989);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 1.467;
    m.box(0x332925, x, 0.459, 1.008, 0.922, 0.921, 0.052);
    m.post(0x332925, x, 0.899, 1.007, 0.923, 0.054).rotation.x = Math.PI / 2;
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 8;
      m.box(
        i % 2 ? 0xc8814f : 0xb5653c,
        x + 0.554 * Math.cos(a),
        0.899 + 0.554 * Math.sin(a),
        1.059,
        0.203,
        0.172,
        0.133,
      ).rotation.z = a;
    }
  }
  m.box(0x646249, 0, 1.737, 0, 4.91, 0.173, 2.192);
  for (let i = 0; i < 8; i++)
    m.oval(0x58813e, (i - 3.5) * 0.54, 1.847, 0.32 * Math.cos(i), 0.925, 0.454, 0.854);
  return m;
}

export function promenade() {
  const m = new Model();
  const paints = [0xc06442, 0xe4c287, 0xf0e3ca, 0xce8747, 0xeaba7b];
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.999,
      h = j === 2 ? 2.918 : 1.521 + 0.448 * Math.cos(j * 2),
      z = 0.124 * Math.sin(j * 4);
    m.box(paints[j]!, x, h / 2, z, 0.982, h, 1.583);
    m.part(
      j === 2 ? cap : roof,
      j === 2 ? 0x316958 : 0xb94829,
      x,
      h + 0.241,
      z,
      1.114,
      j === 2 ? 0.895 : 0.511,
      1.763,
    );
    m.box(wood, x, 0.372, z + 0.797, 0.417, 0.744, 0.038);
    for (const s of sides) m.box(glass, x + s * 0.222, h - 0.312, z + 0.808, 0.212, 0.396, 0.062);
  }
  m.post(ivory, 0, 2.457, 0.919, 0.582, 0.089).rotation.x = Math.PI / 2;
  m.box(dark, 0, 2.564, 0.976, 0.043, 0.23, 0.044);
  return m;
}

export function observatory(marine: boolean) {
  const m = new Model();
  if (marine) {
    m.oval(0x248aa3, 0, 0.074, 0, 4.624, 0.15, 2.804);
    m.post(ivory, 1.29, 0.752, 0, 1.138, 1.486);
    m.post(glass, 1.29, 1.003, 0, 1.359, 0.432);
    m.post(0xcd372e, 1.29, 1.377, 0, 1.653, 0.198);
    m.box(0xb2aca0, -0.619, 0.714, 0, 3.194, 0.149, 0.618);
    for (const s of sides) m.box(0x9ea5ae, -0.619, 0.859, s * 0.298, 3.123, 0.125, 0.078);
  } else {
    m.post(ivory, 0, 0.555, 0, 4.184, 1.111);
    m.post(glass, 0, 0.711, 0, 4.213, 0.512);
    m.part(dome, 0x75a3a6, 0, 1.142, 0, 4.442, 2.607, 4.442);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      m.post(ivory, 2.105 * Math.cos(a), 0.54, 2.105 * Math.sin(a), 0.124, 1.134);
    }
    m.box(0xe99443, 0, 1.018, 2.058, 2.055, 0.198, 0.781);
    m.post(ivory, 0, 2.453, 0, 0.61, 0.112);
  }
  return m;
}

// The monumental Oyunohara and Miwa gates have dark metal pillars and a broad central opening.
export function greatTorii(oyunohara: boolean) {
  const m = new Model();
  const paint = oyunohara ? 0x282d31 : 0x504845;
  const h = oyunohara ? 3.471 : 2.984;
  const w = oyunohara ? 1.26 : 1.412;
  for (const s of sides) {
    m.box(0xaca99b, s * w, 0.108, 0, 0.689, 0.216, 0.916);
    m.post(0x4c4e4a, s * w, 0.321, 0, 0.496, 0.368);
    m.post(paint, s * (w - 0.063), h * 0.533, 0, 0.358, h).rotation.z = 0.046 * s;
    m.post(0x151c24, s * (w - 0.13), h - 0.051, 0, 0.489, 0.153);
    m.beam(paint, [s * 1.257, h + 0.065, 0], [s * 2.176, h + 0.185, 0], 0.237, 0.421);
    m.beam(0x202427, [s * 1.246, h + 0.215, 0], [s * 2.269, h + 0.356, 0], 0.137, 0.501);
    m.box(0x787164, s * w, 0.236, 0.378, 0.311, 0.174, 0.158);
  }
  m.box(paint, 0, h * 0.739, 0, 3.648, 0.206, 0.202);
  m.box(paint, 0, h + 0.069, 0, 2.615, 0.23, 0.421);
  m.box(0x202427, 0, h + 0.217, 0, 2.557, 0.13, 0.501);
  m.box(paint, 0, h * 0.865, 0, 0.348, h * 0.282, 0.201);
  m.box(0xe5ae40, 0, h * 0.867, 0.142, 0.444, 0.684, 0.121);
  m.box(0x333c3c, 0, h * 0.867, 0.214, 0.354, 0.59, 0.048);
  if (oyunohara)
    for (const side of sides)
      m.oval(0xe5ae40, side * 0.065, h * 0.87, 0.248, 0.085, 0.214, 0.034).rotation.z = side * 0.489;
  return m;
}

export function furoBridge() {
  const m = new Model();
  m.oval(0x388ca1, 0, 0.062, 0, 5.196, 0.186, 2.437);
  for (let i = 0; i <= 18; i++) {
    const a = (i * Math.PI) / 18;
    const x = 2.121 * Math.cos(a),
      y = 0.163 + 0.955 * Math.sin(a);
    const rot = Math.atan2(-0.955 * Math.cos(a), 2.121 * Math.sin(a));
    m.box(i % 2 ? 0xbda98c : 0xd1bea2, x, y, 0, 0.451, 0.315, 1.17).rotation.z = rot;
    for (const s of sides) {
      if (i % 2 === 0) m.post(0xa89880, x, y + 0.346, s * 0.508, 0.123, 0.557);
      m.box(0xd4c8ae, x, y + 0.578, s * 0.515, 0.438, 0.104, 0.12).rotation.z = rot;
    }
  }
  return m.bridgeEnds(2.24, 0.27, 1.17);
}
