import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { ivory, Model, sides, slate, glass } from './model';
const coral = 0xf9dfa6;
const rock = new DodecahedronGeometry(0.5);
const hex = new CylinderGeometry(0.5, 0.5, 1, 6);
const umbrella = new CylinderGeometry(0.055, 0.477, 0.304, 10);
type Point = [number, number, number];

function palm(m: Model, x: number, z: number, h: number) {
  m.beam(0x91613a, [x, 0.212, z], [x + 0.187, h, z], 0.099);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const leaf = m.oval(
      i % 2 ? 0x3a8745 : 0x65a539,
      x + 0.187 + 0.305 * Math.cos(a),
      h + 0.066,
      z + 0.305 * Math.sin(a),
      0.918,
      0.097,
      0.253,
    );
    leaf.rotation.set(0, -a, i % 2 ? 0.19 : -0.23, 'YXZ');
  }
}

export function beach(
  kind: 'north' | 'lagoon' | 'city' | 'sun' | 'coral' | 'atoll' | 'kabira' | 'moon' | 'rocks' | 'hatenohama',
) {
  const m = new Model();
  const sandbar = kind === 'hatenohama',
    bay = kind === 'kabira',
    cove = kind === 'moon' || bay;
  const blue = kind === 'north' || kind === 'coral';
  m.oval(blue ? 0x2189ad : 0x228ac0, 0, 0.077, 0, 5.612, 0.178, 2.989);
  m.oval(blue ? 0x24bfa8 : 0x2ac8cc, 0, 0.134, -0.077, 5.038, 0.122, 2.465);
  for (let i = -8; i <= 8; i++) {
    const t = i / 8,
      x = t * 2.194,
      z = sandbar ? 0.426 * Math.sin(t * 2) : -0.807 + t * t * (cove ? 1.43 : 0.561);
    m.oval(coral, x, 0.191, z, 0.977, 0.128, sandbar ? 0.434 + 0.297 * Math.cos(t * 3) : 0.717);
    if (i % 2 === 0) m.oval(0xf3ffff, x * 0.932, 0.201, z + 0.462, 0.475, 0.042, 0.062);
    if (i % 3 === 0 && kind !== 'hatenohama') {
      if (kind === 'rocks' || bay) m.part(rock, 0x80796b, x, 0.382, z + 0.242, 0.621, 0.869, 0.783);
      else m.oval(0x5a913f, x, 0.309, z - 0.061, 0.846, 0.413, 0.665);
    }
  }
  if (sandbar) {
    m.deck(
      ivory,
      [
        [-0.67, 0.582],
        [-0.55, 0.421],
        [0.17, 0.393],
        [0.455, 0.516],
        [0.239, 0.665],
        [-0.559, 0.72],
      ],
      0.162,
      0.228,
    );
    m.box(0x2a6495, -0.186, 0.43, 0.552, 0.419, 0.143, 0.175);
  } else if (kind === 'city' || kind === 'sun') {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.264;
      m.post(ivory, x, 0.581, -0.513, 0.062, 0.801);
      m.part(umbrella, i % 2 ? 0xe5a92e : 0xd94533, x, 0.92, -0.513);
    }
  } else if (kind !== 'rocks') {
    palm(m, -1.126, -0.687, kind === 'coral' ? 1.087 : 1.46);
    palm(m, -1.862, -0.185, 1.121);
  }
  if (bay || kind === 'atoll' || kind === 'lagoon') {
    for (const s of sides) {
      const x = 0.794 * s,
        z = 0.546 + 0.17 * s;
      m.oval(0x7e7861, x, 0.329, z, 0.974, 0.532, 0.603);
      m.oval(0x408238, x, 0.549, z, 0.787, 0.432, 0.611);
    }
  }
  return m;
}

// Make the central navigation channel taller while keeping the low approaches distinct.
export function reefBridge(
  kind: 'irabu' | 'ikema' | 'kurima' | 'aka' | 'kouri' | 'hamahiga' | 'ou' | 'road' | 'nirai',
) {
  const m = new Model();
  const arch = kind === 'aka' || kind === 'ou',
    road = kind === 'road',
    curve = kind === 'nirai';
  const rise = kind === 'irabu' ? 0.855 : road ? 0.122 : arch ? 0.359 : 0.471;
  const n = kind === 'irabu' ? 12 : kind === 'ikema' || kind === 'ou' ? 6 : 8;
  m.box(0x209fb2, 0, 0.068, 0, 6.645, 0.136, 2.482);
  const path = (j: number, z: number, h = 0): Point => {
    const k = j / (2 * n) - 1;
    return [
      3.302 * k,
      (arch ? 1.206 : road ? 0.403 : 0.712) + rise * (1 - k * k) ** (kind === 'irabu' ? 3 : 1) + h,
      z + (curve ? 1.214 * k * k - 0.62 : 0.227 * Math.sin(k * 3)),
    ];
  };
  for (let i = 0; i < 4 * n; i++) {
    m.beam(0x77858d, path(i, 0), path(i + 1, 0), 0.181, road ? 1.297 : 0.814);
    for (const s of sides) {
      const z = s * (road ? 0.62 : 0.39);
      m.beam(ivory, path(i, z, 0.091), path(i + 1, z, 0.091), 0.114, 0.055);
      if (arch && i >= n && i < 3 * n) {
        const from = (q: number): Point => [
          1.657 * q,
          0.214 + 1.021 * Math.sqrt(1 - q * q),
          z * 0.87 + Math.sin(q * 1.5) * 0.227,
        ];
        const q = (i - 2 * n) / n;
        m.beam(kind === 'ou' ? 0xd87439 : 0xe8e4d7, from(q), from(Math.min(1, q + 1 / n)), 0.164).name =
          'sea-arch';
        if (i % 2 === 0) m.beam(0xc5c7ba, from(q), path(i, z * 0.87, -0.047), 0.071);
      }
    }
    if (i % 4 === 0 && (!arch || i <= n || i >= 3 * n)) {
      const [x, y, z] = path(i, 0);
      m.box(0xb7bab0, x, y * 0.5, z, road ? 1.121 : 0.186, y, road ? 1.197 : 0.597).name = 'bridge-pier';
      m.box(0xcdcbbd, x, y - 0.126, z, 0.296, 0.176, 0.898);
      m.oval(0x85e8dd, x, 0.148, z + 0.44, 0.644, 0.061, 0.259);
    }
  }
  for (const s of sides) {
    m.part(rock, 0xac9c83, s * 3.124, 0.217, -0.233, 1.038, 0.794, 1.831);
    m.oval(0x539737, s * 3.073, 0.517, -0.395, 0.974, 0.533, 1.445);
  }
  return m.bridgeEnds(
    3.302,
    path(0, 0)[1] + 0.09,
    road ? 1.297 : 0.814,
    curve ? 0.594 : 0,
    curve ? 0 : 0.227 * Math.sin(3),
  );
}

export function shoreRocks(
  kind: 'hex' | 'elephant' | 'heart' | 'standing' | 'limestone' | 'notch' | 'sacred',
) {
  const m = new Model();
  const dry = kind === 'limestone' || kind === 'sacred';
  m.oval(dry ? 0x738446 : 0x22a6b5, 0, 0.095, 0, 4.571, 0.218, 2.743);
  if (kind === 'hex') {
    for (let i = -3; i <= 3; i++)
      for (let j = -1; j <= 1; j++) {
        const y = 0.37 + 0.136 * Math.sin(i * 3 + j * 4);
        m.part(
          hex,
          (i + j) % 2 ? 0x74695a : 0x9c8c74,
          i * 0.548 + (j ? 0.274 : 0),
          y * 0.5,
          j * 0.476,
          0.611,
          y,
          0.611,
        ).name = 'basalt';
      }
  } else if (kind === 'elephant') {
    for (let j = 0; j <= 12; j++) {
      const a = (j * Math.PI) / 12;
      m.part(
        rock,
        j % 2 ? 0x8f8470 : 0x978e81,
        0.515 + 1.152 * Math.cos(a),
        0.339 + Math.sin(a) * 1.201,
        0,
        0.681,
        0.766,
        1.046,
      );
    }
    m.part(rock, 0x9f8d72, -1.053, 0.812, -0.196, 2.233, 2.04, 1.94);
    m.oval(0x83a839, -0.756, 1.809, -0.209, 2.621, 0.493, 1.795);
  } else if (kind === 'limestone') {
    for (let i = -3; i <= 3; i++) {
      const h = 1.863 + 0.711 * Math.sin(i * 3 + 1),
        z = 0.573 * Math.sin(i * 4);
      m.part(rock, 0x908b7b, i * 0.534, h * 0.51, z, 0.966, h, 1.124);
      m.oval(0x497a38, i * 0.526, 0.364, z + 0.343, 0.816, 0.559, 0.782);
    }
  } else if (kind === 'sacred') {
    for (let j = 0; j < 5; j++)
      m.part(rock, 0xb3a785, 0.078 * Math.sin(j), 0.205, 0.992 - 0.418 * j, 0.827, 0.154, 0.576);
    for (const s of sides) {
      m.part(rock, 0x847e6e, s * 0.824, 1.089, 0, 1.307, 2.819, 1.872).rotation.z = s * 0.384;
      m.oval(0x498141, s * 0.566, 2.225, -0.347, 1.38, 0.682, 1.136);
    }
  } else {
    const standing = kind === 'standing';
    for (const s of sides) {
      const x = s * (standing ? 0.31 : 0.892);
      m.part(
        rock,
        s > 0 ? 0x91836b : 0xb29c81,
        x,
        standing ? 1.246 : 0.563,
        -s * 0.209,
        0.721,
        standing ? 2.64 : 1.122,
        1.115,
      );
      if (!standing)
        for (const q of sides)
          m.part(rock, 0x786f5f, x + 0.238 * q, 1.07, -s * 0.209, 0.848, 1.057, 0.928).rotation.z =
            -q * (kind === 'heart' ? 0.609 : 0.13);
      m.oval(0xc3efe9, x, 0.185, 0.527, 1.512, 0.041, 0.187);
    }
  }
  return m;
}

export function wharf() {
  const m = beach('lagoon');
  m.box(0xb9a580, 1.349, 0.279, -0.045, 1.228, 0.298, 2.429);
  for (const s of sides) {
    m.post(slate, 1.34 + s * 0.463, 0.578, 0.984, 0.135, 0.302);
    m.box(glass, 1.34 + s * 0.463, 0.75, 0.984, 0.218, 0.073, 0.16);
  }
  m.box(ivory, 0.254, 0.341, 0.359, 0.629, 0.319, 1.123);
  m.box(0xce523a, 0.254, 0.552, 0.378, 0.511, 0.145, 0.778);
  palm(m, 1.656, -0.749, 1.699);
  return m;
}
