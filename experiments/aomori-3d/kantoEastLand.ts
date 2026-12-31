import { DodecahedronGeometry } from 'three';
import { Model, sides, glass, ivory, slate } from './model';

const rock = new DodecahedronGeometry(0.5);

export function umihotaru() {
  const m = new Model();
  m.oval(0x3f9aaf, 0, 0.035, 0, 5.62, 0.207, 2.883);
  m.deck(
    0x868984,
    [
      [-2.54, 0],
      [-1.903, 1.002],
      [1.971, 1.002],
      [2.377, 0.657],
      [2.377, -0.663],
      [1.971, -1.002],
      [-1.903, -1.002],
    ],
    0.092,
    0.231,
  );
  for (let i = 0; i < 3; i++) {
    const y = 0.353 + i * 0.255;
    m.box(ivory, -0.26, y, 0, 3.421, 0.076, 1.889);
    if (i === 2) break;
    m.box(slate, -0.26, y + 0.123, 0, 3.349, 0.198, 1.663);
    for (const s of sides) {
      for (let j = -5; j <= 5; j++) m.box(ivory, j * 0.324 - 0.26, y + 0.124, s * 0.897, 0.068, 0.226, 0.066);
    }
  }
  m.box(glass, -0.409, 1.105, -0.209, 2.634, 0.451, 0.996);
  for (let j = -4; j <= 4; j++) {
    m.box(ivory, j * 0.311 - 0.409, 1.296, 0.282, 0.056, 0.646, 0.057);
    m.box(ivory, j * 0.311 - 0.409, 1.444, -0.227, 0.048, 0.059, 1.309).rotation.x = -0.252;
  }
  m.box(0x76abaf, -0.409, 1.41, -0.227, 2.861, 0.074, 1.309).rotation.x = -0.252;
  for (const s of sides) {
    m.box(slate, 1.958, 0.567, s * 0.392, 1.364, 0.107, 0.59).rotation.z = -0.386;
    for (let i = 0; i < 2; i++) {
      const x = 1.683 + 0.449 * i;
      m.box(i ? 0xb84f36 : ivory, x, 1.473 - 0.411 * x, s * 0.392, 0.309, 0.135, 0.192).rotation.z = -0.386;
    }
  }
  return m;
}

export function flowerBeds(kind: 'phlox' | 'lily' | 'canola' | 'tulips' | 'rose') {
  const m = new Model();
  m.oval(0x7ba640, 0, 0.032, 0, 4.773, 0.531, 2.916);
  const colours = {
    phlox: [0xe782ca, 0xa94889, 0xfaf4f2],
    lily: [0xe42726, 0xbf271a, 0xee4b2f],
    canola: [0xf5d83d, 0xffec63, 0xe8b736],
    tulips: [0xe53535, 0xf5a339, 0xd14979],
    rose: [0xe84f72, 0xffb1ba, 0xe33552],
  }[kind];
  for (let i = -5; i <= 5; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i * 0.354,
        z = j * 0.429 + Math.sin(0.81 * i) * 0.115;
      const y = 0.329 - 0.004 * i * i - 0.013 * j * j;
      m.oval(0x488d37, x, y - 0.043, z, 0.51, 0.221, 0.523);
      m.oval(colours[(j + 2) % 3]!, x, y + 0.089, z, 0.287, 0.205, 0.288);
    }
  if (kind === 'rose' || kind === 'lily') {
    for (const s of sides) {
      m.post(0x73432b, 1.65 * s, 0.81, -0.619, 0.132, 1.257);
      m.oval(0x256238, 1.65 * s, 1.422, -0.619, 1.412, 1.011, 1.069);
    }
  }
  if (kind === 'phlox' || kind === 'canola') {
    for (let i = -2; i <= 2; i++)
      m.part(rock, 0x4c804c, i * 0.729, 0.313, -1.089, 1.323, 1.054 + 0.751 * Math.cos(i), 0.99);
  }
  return m;
}

export function kofun(keyhole: boolean) {
  const m = new Model();
  m.oval(0x73a145, 0, 0.051, 0, 4.033, 0.299, 2.59);
  const dx = keyhole ? -0.787 : 0;
  for (let i = 0; i < 3; i++) {
    const radius = 2.22 - 0.41 * i,
      y = 0.316 + 0.251 * i,
      colour = [0x528139, 0x719a39, 0x81b74c][i]!;
    m.post(colour, dx, y, 0, radius, 0.274);
    if (keyhole)
      m.deck(
        colour,
        [
          [dx, y * 0.07 + 0.381],
          [1.8 - 0.29 * i, 1.063 - 0.19 * i],
          [1.8 - 0.29 * i, -1.063 + 0.19 * i],
          [dx, -0.367],
        ],
        y - 0.14,
        0.28,
      );
  }
  for (let i = -2; i <= 2; i++) {
    m.post(0x885635, dx + i * 0.241, 1.104, 0.199 * Math.sin(i * 2), 0.06, 0.379);
    m.oval(0x346d39, dx + i * 0.241, 1.326, 0.199 * Math.sin(i * 2), 0.455, 0.396, 0.403);
  }
  return m;
}

export function boardwalk(boat: boolean) {
  const m = new Model();
  m.oval(0x3098b1, 0, 0.025, 0, 4.832, 0.194, 2.462);
  for (let i = -4; i <= 4; i++) m.box(0x9fe8e5, i * 0.47, 0.12, Math.sin(i) * 0.906, 0.361, 0.034, 0.059);
  const wood = 0x926139;
  if (boat) {
    m.deck(
      wood,
      [
        [-2.041, 0],
        [-1.533, 0.452],
        [1.368, 0.452],
        [2.026, 0],
        [1.591, -0.442],
        [-1.535, -0.442],
      ],
      0.149,
      0.208,
    );
    for (const s of sides) {
      m.box(0x55391e, 0, 0.38, s * 0.435, 3.122, 0.217, 0.051);
      m.beam(wood, [s * 1.51, 0.377, 0], [s * 2.026, 0.473, 0], 0.202, 0.619);
    }
    for (let i = -2; i <= 2; i++) m.box(0xcd9655, i * 0.562, 0.377, 0, 0.283, 0.107, 0.83);
    m.beam(slate, [-1.146, 0.998, -0.74], [-1.562, 0.121, 0.798], 0.064);
  } else {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.49;
      for (const s of sides) m.post(0x918877, x, 0.476, s * 0.41, 0.132, 0.761);
      m.box(wood, x, 0.869, 0, 0.493, 0.094, 1.025);
    }
    for (const s of sides) m.box(ivory, 0, 1.068, s * 0.418, 4.273, 0.063, 0.082);
  }
  if (!boat) return m.bridgeEnds(2.19, 0.916, 1.025);
  return m;
}

export function mountain(overhang: boolean) {
  const m = new Model();
  for (let i = -2; i <= 2; i++) {
    const h = 2.284 - 0.206 * i * i,
      z = -0.036 + 0.185 * Math.sin(i * 2.3);
    m.part(rock, 0x817769, i * 0.689, h * 0.422, z, 1.311, h, 1.679);
    m.part(rock, 0x66854d, i * 0.689, h * 0.861, z, 1.311, 0.584, 1.711);
    // Stepped faces of the former stone quarries beneath the wooded ridge.
    for (let j = 0; j < 3; j++) {
      const y = h * (0.117 + j * 0.226);
      m.box(j % 2 ? 0x958675 : 0xa69984, i * 0.689, y, z + 0.846 - j * 0.123, 0.679, h * 0.229, 0.578);
    }
    m.part(rock, 0x3c7344, i * 0.689, h * 0.881, z - 0.24, 0.675, 0.9, 0.836).rotation.z = -0.338;
  }
  if (overhang) {
    m.box(0x8b8071, 0.273, 1.946, 0.92, 1.083, 0.329, 1.79);
    for (const s of sides) {
      for (let j = 0; j < 4; j++) m.post(slate, 0.27 + s * 0.452, 2.291, 0.463 + j * 0.417, 0.044, 0.353);
      m.box(0x54463c, 0.27 + s * 0.452, 2.473, 1.092, 0.053, 0.056, 1.32);
    }
    m.box(slate, 0.27, 2.473, 1.716, 0.922, 0.055, 0.055);
  }
  return m;
}
