import { DodecahedronGeometry } from 'three';
import { Model, ivory, sides, slate, silver } from './model';

const stone = new DodecahedronGeometry(0.5);
const blue = 0x198fa2,
  wood = 0x81502d;
type Point = [number, number, number];

export function naruto() {
  const m = new Model();
  m.oval(0x22639a, 0, 0.138, 0, 5.24, 0.31, 3.68);
  // The raised outer breakers descend into a deep blue eye.
  for (let i = 0; i < 7; i++) {
    const w = 4.73 - i * 0.645;
    m.oval(
      [0x258abd, 0x37b7d2, 0x60c6cd, 0x41b4cd, 0x2384ac, 0x225897, 0x223875][i]!,
      0,
      0.285 + i * 0.015,
      0,
      w,
      0.108,
      w * 0.688,
    );
  }
  for (let k = 0; k < 3; k++) {
    const foam = (i: number): Point => {
      const t = i / 34,
        r = 0.296 + 1.95 * t,
        a = k * 2.094 + 6.95 * t;
      return [Math.cos(a) * r, 0.452 + Math.pow(t, 4) * 0.183, 0.69 * Math.sin(a) * r];
    };
    for (let i = 0; i < 34; i++) {
      if ((i + k * 4) % 12 === 7) continue;
      const p = foam(i);
      m.beam(i % 4 ? 0xeaffff : 0xaaf6ee, p, foam(i + 1), 0.06 + i * 0.0024).name = 'whirlpool';
      if (i > 20 && i % 3 === 0) m.oval(ivory, p[0] + 0.046, p[1] + 0.107, p[2], 0.107, 0.134, 0.122);
    }
  }
  return m;
}

export function kazura(kind: 'iya' | 'male' | 'female') {
  const m = new Model();
  const n = kind === 'iya' ? 22 : kind === 'male' ? 19 : 15;
  const sag = kind === 'female' ? 0.45 : kind === 'male' ? 0.81 : 0.62;
  m.box(blue, 0, 0.098, 0, 5.81, 0.196, 2.42);
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const x = s * (2.44 + 0.081 * Math.cos(j * 7)),
        z = j * 0.414;
      m.part(stone, j % 2 ? 0x66685d : 0x8f8873, x, 0.75, z, 1.142, 1.97, 0.902);
      m.oval(j % 2 ? 0x649440 : 0x386e3b, x, 1.63, z, 0.97, 0.427, 0.78);
      m.box(0x86e0d6, x * 0.585, 0.208, z, 0.511, 0.023, 0.069);
    }
    for (const z of sides) {
      m.post(wood, s * 2.334, 1.96, z * 0.512, 0.176, 1.84);
      for (let j = 0; j < 4; j++) m.post(0xc6a26a, s * 2.334, 2.52 + j * 0.072, z * 0.512, 0.235, 0.05);
    }
  }
  const knot = (j: number, h: number, s: number): Point => {
    const t = (j * 2) / n - 1;
    return [t * 2.33, 1.75 - sag * (1 - t * t) + h, s * (0.402 + h * 0.138)];
  };
  for (let j = 0; j < n; j++) {
    const [x, y] = knot(j + 0.5, 0, 0);
    const fromDeck = knot(j, 0, 0),
      toDeck = knot(j + 1, 0, 0);
    const board = m.beam(j % 2 ? 0x9a643e : 0xb68149, fromDeck, toDeck, 0.098, 0.966);
    board.scale.y += 0.008;
    for (const s of sides) {
      const from = knot(j, 0, s),
        to = knot(j + 1, 0.926, s);
      for (const h of [0, 0.926]) m.beam(wood, knot(j, h, s), knot(j + 1, h, s), 0.098).name = 'vine';
      m.beam(0xc19a57, from, to, 0.05);
      m.beam(wood, knot(j, 0.926, s), knot(j + 1, 0, s), 0.047);
      if (j % 4 === 1) m.oval(0x648039, x, y + 0.103, s * 0.457, 0.182, 0.19, 0.157);
    }
  }
  return m.bridgeEnds(2.33, 1.799, 0.966);
}

export function shimanami(kind: 'kurushima' | 'tatara' | 'omishima' | 'nagahama' | 'teyui') {
  const m = new Model();
  m.box(blue, 0, 0.055, 0, 7.32, 0.11, 2.27);
  const red = kind === 'nagahama',
    lifting = kind === 'teyui';
  const truss = red || lifting;
  const paint = red ? 0xbe3928 : 0xe8f1e9;
  const n = kind === 'kurushima' ? 3 : 1;
  const w = 6.36 / n;
  for (let i = 0; i <= n; i++) {
    const x = -3.18 + i * w;
    m.box(0x777e76, x, 0.32, 0, 0.443, 0.606, 1.26);
    if (n === 3 || kind === 'tatara') {
      const h = n === 3 ? 2.14 : 3.34;
      for (const s of sides) m.beam(paint, [x, 0.562, s * 0.511], [x, h, s * (n === 3 ? 0.51 : 0.12)], 0.116);
      for (const y of [0.62, h - 0.161])
        m.box(paint, x, y, 0, 0.136, 0.107, y < 1 || n === 3 ? 1.108 : 0.379);
    }
  }
  for (let i = 0; i < n; i++) {
    const start = i * w - 3.18;
    const span = new Model();
    span.name = 'span';
    span.position.set(start, 0.786, 0);
    // Show the movable span in its closed, road-aligned position.
    span.box(slate, w * 0.5, 0, 0, w, 0.142, 1);
    for (const s of sides) {
      const z = s * 0.494;
      span.box(paint, w * 0.5, 0.114, z, w, 0.124, 0.074);
      const point = (j: number): Point => {
        const u = j / 12;
        const arch = 0.228 + 1.17 * Math.sin(u * Math.PI);
        return [u * w, kind === 'omishima' ? arch : truss ? 0.899 : 1.29 - 4.029 * u * (1 - u), z];
      };
      for (let j = 0; j < 12; j++) {
        const from = point(j),
          to = point(j + 1);
        if (kind === 'tatara') {
          span.beam(paint, [j < 6 ? 0 : w, 2.38, s * 0.161], [((j + 0.5) * w) / 12, 0.123, z], 0.047);
        } else {
          span.beam(paint, from, to, 0.077);
          span.beam(paint, from, [from[0], 0.093, z], 0.045);
          if (truss) span.beam(paint, j % 2 ? from : to, [j % 2 ? to[0] : from[0], 0.087, z], 0.059);
        }
      }
    }
    m.add(span);
  }
  if (!lifting)
    for (const s of sides) {
      m.oval(0x527e45, s * 3.32, 0.27, -0.419, 1.258, 0.63, 1.148);
      m.box(silver, s * 3.4, 0.74, 0, 0.48, 0.167, 1);
    }
  return m.bridgeEnds(3.18, 0.857, 1);
}

export function lowBridge(piers: number, legs = 2) {
  const m = new Model();
  m.box(0x168c9e, 0, 0.059, 0, 6.4, 0.118, 2.66);
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * 0.42;
      m.part(
        stone,
        i % 2 ? 0x85867a : 0x707469,
        s * (2.93 + 0.157 * Math.sin(i * 5)),
        0.23,
        z,
        0.802,
        0.65,
        0.787,
      );
      m.oval(i % 2 ? 0x6e973c : 0x41783d, s * 3.041, 0.413, z, 0.686, 0.409, 0.523);
    }
  }
  m.box(0xb7b1a2, 0, 0.674, 0, 6.223, 0.168, 0.843);
  for (let i = 0; i < piers; i++) {
    const x = 5.211 * (i / (piers - 1) - 0.5);
    m.box(0x878d81, x, 0.527, 0, 0.238, 0.166, 0.899).name = 'pier';
    for (let j = 0; j < legs; j++) m.post(0x9ba298, x, 0.287, (j - (legs - 1) / 2) * 0.294, 0.145, 0.49);
    m.box(0x9bded8, x, 0.125, 0.596, 0.192, 0.021, 0.435);
    m.box(0x68cbc7, x + 0.177, 0.125, -0.738, 0.232, 0.024, 0.048);
  }
  return m.bridgeEnds(3.11, 0.758, 0.843);
}
