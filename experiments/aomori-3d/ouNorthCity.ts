import * as T from 'three';
import { Model, glass, ivory, sides, slate, silver } from './model';

const roof = new T.CylinderGeometry(0.32, 0.707, 1, 4).rotateY(Math.PI / 4);
const dome = new T.SphereGeometry(0.5, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2);
const arch = new T.TorusGeometry(0.5, 0.074, 6, 12, Math.PI);
const rock = new T.DodecahedronGeometry(0.5);
const bronze = 0x26655a,
  gold = 0xf6b738,
  timber = 0x70432d;

// Brick courses, voussoirs and recessed glazing wrap around the corner turret.
export function bank(id: string) {
  const m = new Model();
  const corner = id === 'iwate-bank',
    civic = id === 'iwate-kokaido',
    office = id === 'akita-kosaka-office';
  const brick = corner || id === 'akita-akita-red-brick' || id === 'akita-kodama-brewery';
  const paint = brick ? 0xa44732 : office ? 0xedd59e : 0xa4a29d;
  const floors = office ? 3 : 2;
  const h = floors * 0.91 + 0.19;
  const width = civic ? 5 : 4;
  const cols = civic ? 7 : 5;
  m.box(0x817e73, 0, 0.09, 0, width + 0.12, 0.18, 2.13);
  m.box(paint, 0, h / 2, 0, width, h, 2);
  m.part(roof, slate, 0, h + 0.29, 0, width + 0.26, 0.61, 2.31);
  m.box(0x586874, 0, h + 0.61, 0, width * 0.46, 0.065, 1.04);
  for (let f = 0; f <= floors; f++) m.box(ivory, 0, 0.18 + f * 0.91, 0, width + 0.077, 0.091, 2.08);
  for (const side of sides) {
    for (let f = 0; f < floors; f++) {
      const y = 0.58 + f * 0.91;
      for (let i = 0; i < cols; i++) {
        const x = ((i - (cols - 1) / 2) * width) / cols;
        const z = side * 1.026;
        m.box(ivory, x, y, z, 0.42, 0.45, 0.07);
        m.post(ivory, x, y + 0.215, z, 0.42, 0.076).rotation.x = Math.PI / 2;
        m.box(glass, x, y, z + side * 0.037, 0.31, 0.43, 0.03);
        m.post(glass, x, y + 0.21, z + side * 0.038, 0.31, 0.033).rotation.x = Math.PI / 2;
        m.part(arch, 0xffe3b2, x, y + 0.22, z + side * 0.076, 0.38, 0.38, 0.42);
        m.box(0xe5cfad, x, y, z + side * 0.064, 0.03, 0.46, 0.024);
        m.box(ivory, x, y + 0.12, z + side * 0.063, 0.36, 0.035, 0.036);
        m.box(ivory, x, y - 0.235, z + side * 0.046, 0.47, 0.066, 0.118);
      }
      for (const z of [-0.58, 0, 0.58]) {
        m.box(ivory, (side * width) / 2, y, z, 0.075, 0.64, 0.37);
        m.box(glass, side * (width / 2 + 0.04), y, z, 0.03, 0.52, 0.27);
      }
    }
  }
  const x = corner ? -1.265 : 0;
  if (corner) {
    m.post(paint, x, h * 0.5, 0.92, 1.24, h);
    for (const y of [0.2, 1.09, h, h + 0.16]) m.post(ivory, x, y, 0.92, 1.35, 0.115);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.75;
      m.box(glass, x + 0.62 * Math.sin(a), 1.52, 0.92 + 0.62 * Math.cos(a), 0.24, 0.62, 0.065).rotation.y = a;
    }
    m.part(dome, 0x3f6170, x, h + 0.22, 0.92, 1.46, 1.55, 1.46);
    m.post(bronze, x, h + 1.02, 0.92, 0.24, 0.27);
    m.post(gold, x, h + 1.25, 0.92, 0.055, 0.33);
  } else {
    m.box(paint, 0, h / 2, 1, 1.25, h, 0.46);
    m.part(roof, slate, 0, h + 0.22, 1, 1.54, 0.42, 1.05);
    m.box(ivory, 0, h - 0.48, 1.24, 0.67, 0.53, 0.047);
    m.box(glass, 0, h - 0.48, 1.27, 0.54, 0.42, 0.044);
  }
  const z = corner ? 1.53 : 1.25;
  m.box(0x41271f, x, 0.55, z, 0.48, 0.89, 0.12);
  for (const d of sides) m.post(ivory, x + 0.37 * d, 0.57, z + 0.03, 0.125, 0.98);
  m.box(ivory, x, 1.03, z + 0.05, 1, 0.11, 0.33);
  for (let i = 0; i < 3; i++)
    m.box(0xb6afa2, x, 0.125 - 0.04 * i, z + 0.14 + i * 0.116, 0.99, 0.19 - i * 0.06, 0.19);
  return m;
}

export function fort(watch: boolean, rough = false) {
  const m = new Model();
  const w = watch ? 2.95 : 4.4;
  const rows = watch ? 4 : 6;
  const h = rows * 0.266;
  for (let row = 0; row < rows; row++) {
    const n = (watch ? 5 : 7) + (row % 2);
    const width = (w - row * 0.118) / n;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * width;
      const shade = (i * 3 + row * 7) % 4;
      const z = watch ? 0 : Math.min(0, x * 0.41);
      m.box(
        [0x7d8388, 0x9b9992, 0x666f76, 0x8a8a81][shade]!,
        x,
        0.133 + row * 0.266,
        z,
        width - 0.008,
        0.259,
        1.92 - row * 0.106 + shade * 0.027,
      ).rotation.z = rough ? 0.047 * (shade - 1) : 0;
      if (!watch && row === rows - 1) m.box(0x649b3f, x, h + 0.023, z, width + 0.01, 0.077, 1.35);
    }
  }
  if (watch) {
    for (let i = 0; i < 3; i++) {
      const y = h + i * 0.895,
        width = 2.41 - i * 0.42,
        depth = 1.47 - i * 0.17;
      m.box(ivory, 0, y + 0.39, 0, width, 0.78, depth);
      m.box(timber, 0, y + 0.12, 0, width + 0.04, 0.24, depth + 0.04);
      for (const s of sides) {
        for (let j = -1; j <= 1; j++)
          m.box(glass, j * width * 0.274, y + 0.5, s * depth * 0.5, 0.147, 0.31, 0.047);
        m.box(glass, s * width * 0.5, y + 0.48, 0, 0.036, 0.31, 0.224);
      }
      m.part(roof, slate, 0, y + 0.94, 0, width + 0.47, 0.48, depth + 0.55);
      m.box(0x212d3a, 0, y + 0.72, 0, width + 0.47, 0.072, depth + 0.55);
    }
    m.box(silver, 0, h + 3.01, 0, 1, 0.095, 0.22);
    for (const s of sides) m.oval(gold, s * 0.48, h + 3.1, 0, 0.12, 0.23, 0.16);
  }
  return m;
}

export function kanto() {
  const m = new Model();
  m.oval(0x81715e, 0, 0.068, 0, 1.35, 0.136, 0.97);
  for (let row = 0; row < 9; row++) {
    const y = 1.4 + 0.379 * row;
    const lean = (row / 8) ** 2;
    const x = 0.33 * lean,
      z = -0.38 * lean;
    const next = ((row + 1) / 8) ** 2;
    m.beam(0xa87531, [x, y, z], [0.33 * next, y + 0.379, -0.38 * next], 0.069);
    const pairs = row === 8 ? 1 : row === 7 ? 2 : 3;
    m.box(0x995a23, x, y, z, 0.89 * pairs, 0.043, 0.046);
    for (let i = -pairs; i < pairs; i++) {
      const px = x + (i + 0.5) * 0.435;
      m.post(0x622d1a, px, y - 0.182, z, 0.157, 0.352);
      m.oval((i + row) % 2 === 0 ? 0xffd555 : 0xffeb9a, px, y - 0.19, z, 0.338, 0.332, 0.323);
      for (const side of sides) m.oval(0xba3529, px, y - 0.19, z + side * 0.158, 0.131, 0.143, 0.038);
    }
  }
  m.post(timber, 0, 0.7, 0, 0.087, 1.4);
  for (const s of sides) m.box(ivory, 0.43 + s * 0.12, 4.93, -0.49, 0.104, 0.38, 0.09).rotation.z = 0.38 * s;
  return m;
}

export function gallery() {
  const m = new Model();
  m.box(0x8b8c85, 0, 0.11, 0, 4.32, 0.22, 2.19);
  m.box(0x686f70, 0, 1.06, -0.39, 4.14, 1.88, 1.16);
  m.box(glass, 0, 1.06, 0.218, 3.97, 1.64, 0.1);
  for (let i = -6; i <= 6; i++) m.box(0x9ca5a1, i * 0.294, 1.01, 0.27, 0.039, 1.58, 0.045);
  for (const s of sides) {
    m.box(0xc1bfb8, s * 1.684, 1.12, 0.633, 0.77, 1.882, 0.89);
    m.beam(0xd2cfc5, [s * 1.38, 0.184, 1.04], [0, 1.93, 1.04], 0.23, 0.214);
    for (let i = 0; i < 8; i++) {
      const width = (1.31 * (i + 0.5)) / 8;
      m.box(
        i % 2 ? 0xbdbcb6 : 0xb9b8b1,
        s * (1.32 - width / 2),
        0.327 + i * 0.222,
        0.64,
        width + 0.021,
        0.227,
        0.8,
      );
    }
  }
  m.box(0xdfddd5, 0, 2.096, 0, 4.16, 0.159, 2.17);
  for (let k = 0; k < 3; k++)
    m.box(0xb7b8b4, 0, 0.183 - k * 0.05, 1.092 + k * 0.13, 2.5 + 0.11 * k, 0.12, 0.147);
  return m;
}

export function blossom(split: boolean, pine = false) {
  const m = new Model();
  const base = split ? 0.62 : 0;
  if (split)
    for (const s of sides)
      m.part(rock, 0x86857e, s * 0.67, 0.39, 0.09, 1.52, 1.21, 1.64).rotation.z = s * -0.13;
  else m.oval(0x78a640, 0, 0.07, 0, 2.42, 0.165, 1.41);
  const h = pine ? 3.52 : 1.24;
  m.beam(timber, [0, 0, 0], [-0.12, h + base, -0.02], 0.238);
  for (let i = 0; i < 9; i++) {
    const a = 2.4 * i,
      r = (i % 3) * 0.41 + 0.23;
    const x = Math.sin(a) * r - 0.12,
      z = Math.cos(a) * r * 0.67;
    const y = h + base + (1.25 - r) * 0.56;
    m.beam(timber, [-0.1, h + base - 0.51, 0], [x, y, z], 0.102);
    m.part(
      rock,
      pine ? 0x266549 : [0xda6491, 0xf993ae, 0xffbfd0][i % 3]!,
      x,
      y,
      z,
      1.23,
      pine ? 0.57 : 1,
      1.05,
    );
    if (!pine)
      for (let k = 0; k < 5; k++)
        m.oval(
          k % 2 ? 0xffc2ce : 0xffe5e1,
          x + 0.399 * Math.cos(k * 2),
          y + 0.24,
          z + 0.411 * Math.sin(k * 2),
          0.26,
          0.259,
          0.28,
        );
  }
  return m;
}

export function finial() {
  const m = new Model();
  for (const s of sides) {
    m.box(timber, s * 0.68, 0.51, 0, 1.36, 0.123, 0.22);
    m.box(timber, s * 0.68, 0.91, 0, 1.36, 0.13, 0.25);
  }
  m.post(0x4b3626, 0, 0.64, 0, 0.54, 1.28);
  for (const y of [1.18, 1.34, 1.68]) m.post(bronze, 0, y, 0, 0.738, 0.085);
  m.post(0x387a6e, 0, 1.48, 0, 0.585, 0.44);
  m.oval(bronze, 0, 2.01, 0, 0.782, 0.719, 0.782);
  m.part(new T.ConeGeometry(0.29, 0.64, 12), bronze, 0, 2.43, 0);
  for (const s of sides) m.oval(gold, 0, 0.885, s * 0.261, 0.106, 0.106, 0.042);
  return m;
}
