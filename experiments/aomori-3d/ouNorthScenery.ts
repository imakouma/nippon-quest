import * as T from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const boulder = new T.DodecahedronGeometry(0.5);
const taper = new T.CylinderGeometry(0.28, 0.5, 1, 8);
const spike = new T.ConeGeometry(0.5, 1, 8);
const gold = 0xf3bc43,
  wood = 0x875432,
  blue = 0x319bbc;

export function garden(
  kind:
    | 'lotus'
    | 'hydrangeas'
    | 'wisteria'
    | 'forest'
    | 'cedar'
    | 'snow'
    | 'trunks'
    | 'islands'
    | 'stone'
    | 'circles'
    | 'latitude'
    | 'pasture',
) {
  const m = new Model();
  const water = ['lotus', 'trunks', 'stone', 'islands'].includes(kind);
  m.oval(water ? blue : kind === 'snow' ? 0xdceef3 : 0x78ac48, 0, 0.07, 0, 4, 0.22, 2.39);
  if (kind === 'circles' || kind === 'latitude') {
    if (kind === 'latitude') m.post(0xb9b6a8, 0, 0.15, 0, 1.95, 0.22);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      m.part(
        boulder,
        i % 2 ? 0x807b70 : 0xb7b1a2,
        1.51 * Math.cos(a),
        0.206,
        0.842 * Math.sin(a),
        0.246,
        0.273 + (i % 3) * 0.069,
        0.258,
      );
    }
    for (let i = -2; i <= 2; i++)
      m.part(
        taper,
        0x626767,
        kind === 'latitude' ? 0 : i * 0.24,
        0.35,
        i * 0.239,
        0.26,
        kind === 'latitude' ? 1.04 - i * 0.25 : 0.53,
        0.28,
      );
  } else if (kind === 'stone') {
    m.part(boulder, 0x72787a, 0, 0.91, -0.09, 0.855, 2.21, 0.81).rotation.z = -0.33;
    for (const s of sides) m.oval(0xa2e2df, 0, 0.156, s * 0.52, 1.51, 0.064, 0.072);
  } else if (kind === 'wisteria') {
    for (const s of sides) for (const t of sides) m.post(wood, 1.45 * s, 0.87, t * 0.57, 0.121, 1.57);
    for (let k = -3; k <= 3; k++) m.box(wood, 0, 1.69, k * 0.24, 3.24, 0.089, 0.103);
    for (let i = 0; i < 33; i++) {
      const x = (i % 11) * 0.294 - 1.47,
        z = Math.floor(i / 11) * 0.64 - 0.64;
      m.oval(0x4a843c, x, 1.76, z, 0.632, 0.35, 0.71);
      m.part(spike, i % 2 ? 0x9057ba : 0xc787df, x, 1.44, z, 0.32, 0.76 + (i % 4) * 0.14, 0.33).rotation.x =
        Math.PI;
    }
  } else if (kind === 'pasture') {
    for (let i = -2; i <= 2; i++) m.post(ivory, 0.703 * i, 0.49, i * 0.08, 0.12, 0.916);
    for (const y of [0.36, 0.68]) m.box(ivory, 0, y, 0, 3.36, 0.11, 0.086).rotation.y = -0.11;
    for (let i = 0; i < 9; i++)
      m.oval(0xe1ce65, Math.sin(i * 3) * 1.5, 0.17, 0.49 * Math.cos(i), 0.21, 0.3, 0.22);
  } else {
    const flowers = kind === 'lotus' || kind === 'hydrangeas';
    const n = flowers ? 23 : 9;
    if (kind === 'cedar') m.box(0xca9f65, 0, 0.14, 0, 1.33, 0.14, 2.19);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = Math.sqrt((i + 0.3) / n);
      const x = kind === 'cedar' ? (i % 2 ? 1 : -1) : Math.sin(a) * r * 1.56;
      const z = kind === 'cedar' ? Math.floor(i / 2) * 0.411 - 0.83 : Math.cos(a) * r * 0.886;
      const h = 1.15 + 0.66 * Math.sin(1.4 * i);
      if (flowers) {
        m.oval(0x338a44, x, 0.2, z, 0.693, 0.13, 0.495);
        if (kind === 'hydrangeas' || i % 3 === 0) {
          const y = kind === 'lotus' ? 0.39 : 0.58;
          m.post(0x457843, x, y / 2, z, 0.043, y);
          for (let j = 0; j < 5; j++)
            m.oval(
              kind === 'lotus' ? 0xff91b4 : i % 2 ? 0x7a8ade : 0x5dcef4,
              x + Math.sin(j * 1.256) * 0.139,
              y,
              z + Math.cos(j * 1.256) * 0.139,
              0.242,
              0.319,
              0.224,
            );
          m.oval(kind === 'lotus' ? gold : 0xb5d4ff, x, y + 0.079, z, 0.229, 0.211, 0.234);
        }
      } else if (kind === 'snow' || kind === 'cedar') {
        for (let j = 0; j < 3; j++)
          m.part(
            spike,
            kind === 'snow' ? 0xe5f6ff : 0x225f42,
            x,
            0.51 + j * h * 0.326,
            z,
            0.943 - j * 0.16,
            h * 0.75,
            0.921 - j * 0.16,
          );
      } else {
        if (kind === 'islands') m.oval(0x6d9e3c, x, 0.214, z, 0.95, 0.473, 0.746);
        const top = kind === 'islands' ? 0.65 : h;
        m.post(0x8c735a, x, top / 2, z, 0.119, top);
        if (kind !== 'trunks') m.part(boulder, i % 2 ? 0x39773f : 0x61a045, x, top, z, 0.869, 0.747, 0.871);
      }
    }
  }
  return m;
}

export function rocks(
  kind:
    | 'grotto'
    | 'mine'
    | 'arch'
    | 'sea'
    | 'steam'
    | 'ash'
    | 'lava'
    | 'cliffs'
    | 'lake'
    | 'stalactite'
    | 'turtle'
    | 'head'
    | 'pair',
) {
  const m = new Model();
  const dry = ['mine', 'ash', 'lava', 'turtle', 'grotto'].includes(kind);
  const paint = kind === 'ash' ? 0xe2dbcb : kind === 'lava' ? 0x454044 : 0x686775;
  m.oval(dry ? paint : kind === 'lake' ? 0x1163a7 : blue, 0, 0.081, 0, 4, 0.23, 2.54);
  if (kind === 'arch' || kind === 'sea' || kind === 'grotto' || kind === 'mine') {
    const n = kind === 'arch' ? 3 : 1;
    for (let j = 0; j < n; j++)
      for (let i = 0; i <= 10; i++) {
        const a = (i * Math.PI) / 10;
        const x = (j - (n - 1) * 0.5) * 1.166 + (n === 1 ? 1.29 : 0.585) * Math.cos(a);
        const y = 0.349 + (n === 1 ? 1.44 : 0.872) * Math.sin(a);
        m.part(
          boulder,
          i % 3 ? paint : 0x88848a,
          x,
          y,
          -0.19 + 0.093 * Math.sin(i * 4),
          n === 1 ? 1.2 : 0.667,
          1.13,
          1.45,
        );
      }
    if (dry) m.oval(0x25262f, 0, 0.65, -0.54, 2.09, 2.11, 0.499);
    if (kind === 'mine') for (const s of sides) m.box(slate, s * 0.21, 0.197, 0.55, 0.071, 0.042, 1.41);
  } else if (kind === 'turtle' || kind === 'head') {
    const head = kind === 'head';
    m.part(boulder, paint, -0.21, head ? 0.95 : 0.49, -0.04, head ? 1.75 : 2.76, head ? 2.32 : 1.11, 1.657);
    m.part(boulder, paint, 0.78, head ? 1.94 : 0.47, 0.177, 1.57, 0.69, 0.86);
    for (const s of sides) m.part(boulder, paint, 0.55, head ? 1.31 : 0.16, s * 0.48, 1.27, 0.366, 0.543);
  } else {
    const paired = kind === 'pair' || kind === 'steam';
    for (let i = 0; i < 13; i++) {
      const a = i * 0.483,
        x = 1.47 * Math.cos(a),
        z = 0.908 * Math.sin(a);
      const h =
        kind === 'lava'
          ? 0.28 + 0.12 * (i % 4)
          : paired
            ? 1.37 + Math.cos(a) * 0.451
            : kind === 'lake'
              ? 0.53
              : 1.73 + 0.52 * Math.cos(2.37 * i);
      if (paired && Math.abs(x) < 1.01) continue;
      if (z > 0.33 && !['lake', 'lava'].includes(kind)) continue;
      m.part(boulder, paint, x, h * 0.38, z, 1.06, h * 1.18, 1.067);
      if (kind === 'cliffs') m.oval(0x508445, x, h * 0.87, z, 0.993, 0.279, 0.787);
      if (kind === 'stalactite')
        m.part(spike, ivory, x, 1.56, z + 0.4, 0.31, h * 0.8, 0.31).rotation.x = Math.PI;
    }
    if (kind === 'steam' || kind === 'ash')
      for (let i = 0; i < 11; i++)
        m.oval(0xeeeade, 0.28 * Math.cos(i * 4), 0.39 + i * 0.193, Math.sin(i) * 0.28, 0.436, 0.588, 0.42);
  }
  return m;
}

export function train(kind: 'blue' | 'express' | 'local' | 'bike' | 'lift') {
  const m = new Model();
  const lift = kind === 'lift',
    bike = kind === 'bike';
  if (lift) {
    m.part(spike, 0xc6d3dc, 0, 0.69, -0.31, 2.67, 1.58, 1.278);
    m.beam(slate, [-1.88, 1.79, 0], [1.88, 2.72, 0], 0.077);
    m.post(slate, 0, 2, 0, 0.09, 0.54);
  } else
    for (const s of sides) {
      m.box(slate, 0, 0.065, s * 0.43, 4.53, 0.126, 0.099);
      for (const x of [-1.49, -0.947, 0.947, 1.49])
        m.post(0x3d3734, x, 0.314, 0.437 * s, 0.393, 0.179).rotation.x = Math.PI / 2;
    }
  const paint = lift || bike ? 0xcc4032 : kind === 'local' ? ivory : kind === 'blue' ? 0x1c3b85 : 0x2a688f;
  const w = lift ? 1.558 : 4;
  m.box(paint, 0, 0.52, 0, w, 0.28, 1.21);
  if (bike) {
    for (const x of [-0.6, 0.6]) {
      m.beam(paint, [x - 0.49, 0.66, 0], [x, 0.98, 0], 0.083);
      m.beam(paint, [x, 0.98, 0], [x + 0.47, 0.66, 0], 0.083);
      m.box(slate, x, 1.08, 0, 0.36, 0.128, 0.443);
      m.box(slate, x + 0.39, 1.19, 0, 0.075, 0.072, 0.665);
    }
  } else {
    m.box(paint, 0, 1.061, 0, w, 1.016, 1.203);
    m.box(0x8d969e, 0, 1.597, 0, w + 0.088, 0.121, 1.227);
    for (const s of sides) {
      m.box(kind === 'local' ? 0xbc2626 : gold, 0, 0.756, s * 0.612, w, 0.064, 0.035);
      for (let i = 0; i < (lift ? 3 : 9); i++)
        m.box(0x83c4da, (i - (lift ? 1 : 4)) * 0.416, 1.186, 0.609 * s, 0.345, 0.461, 0.055);
      m.box(glass, w * 0.5 * s, 1.182, 0, 0.034, 0.443, 0.91);
    }
  }
  return m;
}
