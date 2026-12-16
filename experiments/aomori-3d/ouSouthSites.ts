import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const bronze = 0x365550,
  gold = 0xd7a945,
  trim = 0x523125;
const rock = new DodecahedronGeometry(0.5);
const hip = new CylinderGeometry(0.18, 0.5, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2);
const cap = new CylinderGeometry(0.07, 0.5, 1, 8);

export function horseman() {
  const m = new Model();
  m.box(0x685f57, 0, 0.11, 0, 3.3, 0.22, 1.78);
  m.box(0x948977, 0, 0.51, 0, 2.96, 0.61, 1.52);
  m.box(0x404a4a, 0, 0.53, 0.77, 0.64, 0.38, 0.04);
  m.box(0x5c696a, 0, 0.88, 0, 3.14, 0.16, 1.68);
  m.oval(bronze, 0, 2.04, 0, 1.95, 0.72, 0.7);
  m.oval(0x284442, -0.62, 2, 0, 0.77, 0.83, 0.71);
  for (const side of sides) {
    const z = side * 0.22;
    for (const leg of sides) {
      const knee = leg * 0.73 + side * 0.12,
        hoof = leg * 0.81 - side * 0.18;
      m.beam(bronze, [leg * 0.55, 2, z], [knee, 1.45, z], 0.21);
      m.beam(0x274641, [knee, 1.45, z], [hoof, 1.04, z], 0.117);
      m.box(0x243636, hoof, 1, z, 0.22, 0.14, 0.17);
    }
    m.beam(0x203939, [-0.12, 2.45, 0], [0.21, 2.18, 0.39 * side], 0.18);
    m.beam(bronze, [0.21, 2.18, 0.39 * side], [0.12, 1.83, 0.4 * side], 0.13);
    m.beam(bronze, [0, 2.97, side * 0.18], [0.32, 2.67, side * 0.15], 0.15);
    m.beam(0x769486, [0.32, 2.67, 0.15 * side], [1.33, 2.52, 0.17 * side], 0.04);
    m.beam(bronze, [1, 2.98, side * 0.1], [0.95, 3.18, side * 0.13], 0.094);
  }
  m.oval(bronze, 0.8, 2.42, 0, 0.59, 1.28, 0.53).rotation.z = -0.43;
  m.oval(0x3b5c52, 1.19, 2.79, 0, 0.84, 0.43, 0.39).rotation.z = -0.51;
  m.oval(0x253f39, -1.05, 1.71, 0, 0.35, 1.23, 0.36).rotation.z = -0.41;
  m.part(cap, bronze, -0.12, 2.66, 0, 0.92, 0.73, 0.77);
  m.oval(bronze, -0.116, 3.07, 0, 0.56, 0.75, 0.59);
  m.oval(0x1f3534, -0.068, 3.53, 0, 0.4, 0.48, 0.43);
  m.post(bronze, -0.11, 3.68, 0, 0.69, 0.095);
  m.oval(bronze, -0.13, 3.73, 0, 0.51, 0.4, 0.5);
  // The helmet crest follows a shallow crescent across the brow.
  for (let i = -4; i < 4; i++) {
    const arc = (j: number): [number, number, number] => [0.18 + j * 0.076, 3.78 + j * j * 0.02, j * 0.101];
    m.beam(gold, arc(i), arc(i + 1), 0.09 - Math.abs(i + 0.5) * 0.017);
  }
  return m;
}

export function hall(kind: 'zuihoden' | 'kaisan' | 'godai' | 'pagoda' | 'castle' | 'church' | 'inn') {
  const m = new Model();
  const shrine = kind === 'zuihoden',
    cliff = kind === 'kaisan' || kind === 'godai',
    keep = kind === 'castle',
    pagoda = kind === 'pagoda';
  const tiers = keep || pagoda ? 5 : kind === 'inn' ? 3 : 1;
  const base = cliff ? 1.86 : keep ? 0.65 : 0.24;
  if (cliff) {
    for (let i = -2; i <= 2; i++) {
      m.part(rock, i % 2 ? 0x898677 : 0x706958, i * 0.54, 0.76, -0.35, 1.25, 2.3 - 0.08 * i * i, 1.95);
      m.box(trim, i * 0.65, 0.99, 0.79, 0.11, 1.73, 0.11);
      m.beam(0xa26a3a, [i * 0.65, 0.93, 0.79], [i * 0.65, base, 1.18], 0.1);
    }
    m.box(trim, 0, 1.68, 0.8, 3.34, 0.125, 0.14);
  }
  m.box(cliff ? 0x996139 : 0x807b73, 0, base - 0.12, 0, 3.71, 0.24, 2.46);
  if (keep) m.part(hip, 0x706b64, 0, 0.34, 0, 4.24, 1.17, 3.23);
  const wall = shrine
    ? 0x25212a
    : keep || kind === 'church'
      ? ivory
      : kind === 'kaisan'
        ? 0xb94726
        : 0x995c38;
  const paint = shrine ? 0x1e4348 : keep ? 0x9b3e35 : kind === 'inn' ? 0x9a3832 : slate;
  const post = shrine ? 0xbd3624 : trim;
  let y = base;
  for (let j = 0; j < tiers; j++) {
    const w = pagoda ? 1.8 - j * 0.2 : 2.85 - j * (keep ? 0.406 : 0.09),
      d = pagoda ? w : 1.68 - j * 0.14;
    const h = pagoda ? 0.72 : tiers > 1 ? 0.91 : 1.5;
    m.box(wall, 0, y + h * 0.5, -0.09, w, h, d);
    for (const side of sides) {
      const z = (side * d) / 2 - 0.09;
      for (let k = -2; k <= 2; k++) {
        const x = (k * w) / 5;
        m.box(shrine ? gold : trim, x, y + h * 0.53, z, w * 0.147, h * 0.67, 0.08);
        m.box(
          shrine ? 0x18554f : kind === 'inn' ? 0xffcf71 : glass,
          x,
          y + h * 0.53,
          z + side * 0.05,
          w * 0.112,
          h * 0.57,
          0.031,
        );
        m.box(post, x, y + h * 0.53, z + side * 0.073, 0.034, h * 0.61, 0.019);
      }
      for (const s of sides) m.box(post, s * w * 0.485, y + h / 2, z, 0.112, h, 0.16);
      m.box(shrine ? gold : trim, 0, y + h - 0.1, z, w + 0.21, 0.1, 0.22);
      if (kind === 'inn' || cliff || shrine) {
        for (let k = -4; k <= 4; k++) m.box(post, (k * w) / 8, y + 0.16, z + side * 0.31, 0.06, 0.33, 0.06);
        m.box(shrine ? gold : trim, 0, y + 0.32, z + side * 0.31, w + 0.1, 0.06, 0.06);
        m.box(trim, 0, y, z + side * 0.22, w + 0.35, 0.1, 0.59);
      }
    }
    y += h;
    const rw = w + (pagoda ? 1.42 : 0.89),
      rd = d + 0.95;
    m.box(0x442d24, 0, y, -0.09, rw * 0.99, 0.087, rd * 0.99);
    m.part(hip, paint, 0, y + 0.297, -0.09, rw, 0.55, rd);
    m.box(shrine ? gold : paint, 0, y + 0.59, -0.09, rw * 0.47, 0.089, 0.118);
    if (shrine)
      for (const side of sides) {
        for (let i = -6; i <= 6; i++)
          m.box(
            [0xe1ac35, 0x266784, 0x169274, 0xb64020][(i + 6) % 4]!,
            i * 0.23,
            y - 0.22,
            side * 0.97 - 0.09,
            0.19,
            0.135,
            0.09,
          );
        m.post(gold, side * 1.04, y - 0.73, 0.96, 0.096, 1.41);
        m.beam(gold, [side * 0.72, y + 0.58, -0.1], [side * 1.87, y + 0.06, 1.18], 0.058);
      }
    y += pagoda ? 0.28 : 0.37;
  }
  if (pagoda || kind === 'church') {
    m.post(trim, 0, y + 0.55, 0, 0.088, 1.79);
    if (pagoda)
      for (let j = 0; j < 7; j++) m.post(0x917145, 0, y + 0.36 + j * 0.132, 0, 0.38 - j * 0.029, 0.074);
    else {
      m.part(cap, 0x446557, 0, y + 0.52, 0, 1.21, 1.28, 1.21);
      m.box(gold, 0, y + 1.31, 0, 0.46, 0.098, 0.1);
    }
  }
  if (shrine) {
    m.box(0x51201b, 0, base + 0.58, 0.81, 0.93, 1.13, 0.13);
    m.box(gold, 0, base + 0.58, 0.898, 0.05, 1.13, 0.061);
    m.part(hip, paint, 0, base + 1.42, 1.07, 1.76, 0.54, 0.92);
    for (let j = 0; j < 3; j++) m.box(0xa59a8b, 0, 0.18 - j * 0.068, 1.18 + j * 0.16, 1.11, 0.14, 0.18);
  }
  return m;
}

export function civic(kind: 'clock' | 'octagon' | 'school' | 'museum' | 'glass' | 'station' | 'aquarium') {
  const m = new Model(),
    stone = kind === 'clock',
    oct = kind === 'octagon',
    glassy = kind === 'glass' || kind === 'aquarium';
  const brick = stone ? 0x9c8b7b : oct ? 0xf4c9a9 : kind === 'school' ? 0xffefd8 : 0xd6d7cb;
  const roof = oct ? 0x9a3137 : 0x44586b;
  const floors = oct || kind === 'glass' ? 3 : kind === 'museum' ? 1 : 2;
  const h = 0.88 * floors,
    w = 4.28;
  m.box(0x928f85, 0, 0.09, 0, w + 0.37, 0.18, 2.57);
  if (oct) {
    const octagon = new CylinderGeometry(0.5, 0.5, 1, 8).rotateY(Math.PI / 8);
    for (let j = 0; j < 3; j++) {
      const r = 1.52 - j * 0.22,
        y = 0.18 + j * 1.03;
      m.part(octagon, brick, 0, y + 0.45, 0, r * 2, 0.9, r * 2);
      m.part(cap, roof, 0, y + 1.16, 0, r * 2 + 0.46, 0.91, r * 2 + 0.46).rotation.y = Math.PI / 8;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        m.box(glass, Math.sin(a) * r * 0.93, y + 0.45, Math.cos(a) * r * 0.93, 0.43, 0.66, 0.045).rotation.y =
          a;
        m.post(ivory, Math.sin(a + Math.PI / 8) * r, y + 0.45, Math.cos(a + Math.PI / 8) * r, 0.091, 0.9);
      }
    }
    m.post(roof, 0, 3.98, 0, 0.08, 0.81);
    return m;
  }
  m.box(brick, 0, h / 2 + 0.16, 0, w, h, 2);
  for (let row = 0; row < floors; row++) {
    const y = 0.18 + row * 0.88;
    m.box(ivory, 0, y, 0, w + 0.1, 0.069, 2.07);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) {
        m.box(stone ? 0xeadcc5 : 0x566b79, i * 0.45, y + 0.43, s * 1.02, glassy ? 0.439 : 0.32, 0.7, 0.054);
        m.box(glassy ? 0x54a2b3 : glass, i * 0.45, y + 0.44, s * 1.059, glassy ? 0.399 : 0.242, 0.56, 0.036);
        m.box(0x91b8c3, i * 0.45, y + 0.52, s * 1.084, glassy ? 0.399 : 0.242, 0.045, 0.025);
      }
      for (let j = -1; j <= 1; j++) m.box(glass, (s * w) / 2, y + 0.45, j * 0.59, 0.049, 0.59, 0.32);
    }
  }
  if (glassy || kind === 'museum') {
    m.box(roof, 0, h + 0.21, 0, w + 0.21, 0.15, 2.12);
    if (kind === 'aquarium') m.oval(0x59adc0, 0, h + 0.17, 0, 4.35, 1.8, 2.06);
  } else m.part(hip, roof, 0, h + 0.42, 0, w + 0.32, 0.49, 2.4);
  m.box(glass, 0, 0.59, 1.15, 0.77, 0.9, 0.133);
  m.box(ivory, 0, 1.09, 1.21, 1.13, 0.09, 0.55);
  if (stone || kind === 'station') {
    m.box(brick, 0, 1.32, 0.17, 1.12, 2.41, 1.96);
    m.box(roof, 0, 2.5, 0.17, 1.31, 0.14, 2.16);
    m.box(brick, 0, 2.88, 0.22, 0.84, 0.78, 0.85);
    m.part(hip, roof, 0, 3.51, 0.22, 1.17, 0.52, 1.16);
    m.post(gold, 0, 3.87, 0.22, 0.056, 0.38);
    for (const side of sides) {
      m.box(0xf4e1bd, side * 0.47, 1.28, 1.17, 0.13, 2.12, 0.14);
      m.post(ivory, 0, 2.91, 0.22 + side * 0.44, 0.61, 0.059).rotation.x = Math.PI / 2;
    }
    m.box(0x24313a, 0, 2.99, 0.699, 0.04, 0.2, 0.032);
    m.box(0x24313a, 0.069, 2.91, 0.699, 0.166, 0.043, 0.032);
    m.box(glass, 0, 1.72, 1.171, 0.5, 0.7, 0.075);
    m.box(glass, 0, 0.57, 1.19, 0.59, 0.87, 0.12);
  }
  return m;
}
