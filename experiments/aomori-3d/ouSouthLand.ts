import { ConeGeometry, CylinderGeometry, DodecahedronGeometry, TorusGeometry } from 'three';
import { Model, sides, ivory, glass } from './model';

const rock = new DodecahedronGeometry(0.5);
const cone = new ConeGeometry(0.5, 1, 8);
const slope = new CylinderGeometry(0.245, 0.5, 1, 16);
const rim = new TorusGeometry(0.42, 0.08, 7, 18).rotateX(Math.PI / 2);

function tree(m: Model, x: number, y: number, z: number, h: number, paint: number, cedar = false) {
  m.post(0x74452b, x, y + h * 0.34, z, h * 0.115, h * 0.68);
  for (const s of sides) {
    if (cedar) {
      m.part(
        cone,
        s < 0 ? 0x155541 : 0x347e50,
        x,
        y + h * (0.68 + s * 0.135),
        z,
        h * (0.62 - s * 0.09),
        h * 0.71,
        h * (0.62 - s * 0.09),
      );
    } else {
      m.beam(0x734a32, [x, y + h * 0.29, z], [x + s * h * 0.25, y + h * 0.64, z + s * h * 0.09], h * 0.068);
      m.part(rock, paint, x + s * h * 0.223, y + h * 0.68, z + s * h * 0.11, h * 0.64, h * 0.56, h * 0.68);
    }
  }
  if (!cedar)
    m.part(rock, paint === 0x267342 ? 0x51a443 : 0xffc2cc, x, y + h * 0.878, z, h * 0.72, h * 0.48, h * 0.61);
}

export function park(
  kind: 'avenue' | 'hill' | 'pine' | 'cedar' | 'sakura' | 'cherry' | 'snow' | 'garden' | 'field' | 'sport',
) {
  const m = new Model(),
    snow = kind === 'snow',
    hill = kind === 'hill',
    avenue = kind === 'avenue',
    lawn = kind === 'sport';
  m.box(snow ? 0xc4d6e1 : 0x78ae46, 0, 0.087, 0, 4, 0.174, 2.18);
  if (lawn) {
    for (let i = -4; i <= 4; i++) m.box(i % 2 ? 0x4d9f48 : 0x438d3e, i * 0.42, 0.16, 0, 0.42, 0.08, 2.09);
    for (const s of sides) {
      m.box(ivory, 0, 0.21, s * 0.91, 3.52, 0.022, 0.046);
      m.box(ivory, 1.76 * s, 0.21, 0, 0.047, 0.022, 1.84);
      for (const side of sides) m.box(ivory, s * 1.76, 0.38, side * 0.36, 0.054, 0.37, 0.053);
      m.box(ivory, s * 1.76, 0.57, 0, 0.05, 0.06, 0.79);
    }
    m.box(ivory, 0, 0.218, 0, 0.049, 0.021, 1.82);
    m.part(rim, ivory, 0, 0.22, 0, 0.74, 0.178, 0.74);
  } else if (kind === 'garden' || kind === 'field') {
    for (let row = -2; row <= 2; row++)
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.344,
          z = row * 0.39,
          h = 0.43 + Math.cos(i * 3 + row) * 0.064;
        m.part(rock, 0x328744, x, 0.27, z, 0.39, 0.37, 0.45);
        m.oval(
          kind === 'field' ? 0xffce45 : [0xcb2846, 0xff7e84, 0xf5d25f, 0xd33661, 0xf9f2e5][row + 2]!,
          x,
          h,
          z,
          0.29,
          0.22,
          0.31,
        );
      }
  } else if (kind === 'cedar' || kind === 'cherry') {
    tree(m, 0, 0.13, 0, 3.27, 0xf887a5, kind === 'cedar');
    if (kind === 'cedar') {
      // Two upright leaders and a spreading base give the Kosugi cedar its forked crown.
      for (const s of sides) {
        tree(m, 0.72 * s, 0.17, 0.26 * s, 2.65, 0x267342, true);
        m.part(rock, 0x2d7544, 0.78 * s, 1.14, -0.25 * s, 1.84, 1.42, 1.48);
      }
    }
    if (kind === 'cherry')
      for (let i = -4; i <= 4; i++)
        m.oval(
          i % 2 ? 0xffb7ca : 0xf382a4,
          i * 0.389,
          1.87 + 0.16 * Math.cos(i * 2),
          0.644,
          0.52,
          1.36,
          0.53,
        );
  } else if (snow) {
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 4; j++)
        m.part(
          rock,
          j % 2 ? 0xfafaff : 0xbfdff3,
          i * 0.737 + Math.sin(i + j) * 0.116,
          0.43 + j * (0.44 + Math.cos(i) * 0.13),
          Math.sin(i) * 0.36,
          0.94 - j * 0.088,
          0.91,
          0.9,
        );
  } else if (hill) {
    m.oval(0x609340, 0, 0.11, 0, 4.32, 2.46, 2.53);
    for (let row = 0; row < 3; row++)
      for (let j = -2; j <= 2; j++) {
        const x = j * (0.71 - row * 0.068),
          z = 0.85 - row * 0.51,
          y = 0.28 + row * 0.44 - 0.083 * j * j;
        tree(
          m,
          x,
          y,
          z,
          0.81 + Math.cos(j + row) * 0.116,
          [0xf36993, 0xffb9cb, 0xffbf44, 0xeb4a85, 0xf49fb1][(j + 2 + row) % 5]!,
        );
      }
  } else {
    m.box(avenue ? 0x637175 : 0xceae74, 0, 0.17, 0, 4.03, 0.064, 1.13);
    if (avenue) for (let j = -4; j <= 4; j++) m.box(ivory, j * 0.457, 0.21, 0, 0.23, 0.027, 0.034);
    for (const side of sides)
      for (let i = -2; i <= 2; i++) {
        const h = 1.71 + Math.cos(i * 2 + side) * 0.19;
        tree(m, i * 0.8, 0.174, side * 0.805, h, kind === 'sakura' ? 0xf2839b : 0x267342, kind === 'pine');
      }
  }
  return m;
}

export function nature(
  kind:
    | 'crater'
    | 'azuma'
    | 'islands'
    | 'marsh'
    | 'wetland'
    | 'lotus'
    | 'sunken'
    | 'cave'
    | 'dam'
    | 'geyser'
    | 'pillar'
    | 'cliffs',
) {
  const m = new Model();
  if (kind === 'azuma' || kind === 'crater') {
    const dry = kind === 'azuma';
    m.part(slope, dry ? 0x727561 : 0x508550, 0, 0.36, 0, 4.3, 0.72, 2.75);
    m.part(slope, dry ? 0x98785b : 0x8d8771, 0, 0.81, 0, 3.09, 0.63, 2.19);
    m.part(rim, dry ? 0xc59d78 : 0xa29882, 0, 1.12, 0, 2.1, 2.31, 1.52);
    m.oval(dry ? 0x684838 : 0x27c4b9, 0, 1.11, 0, 1.51, 0.105, 1.04);
    for (let j = 0; j < 13; j++) {
      const a = (j * 2 * Math.PI) / 13;
      m.part(
        rock,
        dry ? 0xa98666 : 0x8c866f,
        Math.cos(a) * 1.16,
        0.92 + 0.124 * Math.sin(3 * a),
        Math.sin(a) * 0.745,
        0.44,
        0.58,
        0.42,
      );
    }
    return m;
  }
  m.oval(kind === 'marsh' || kind === 'wetland' ? 0x7d9c41 : 0x298ea2, 0, 0.014, 0, 4.17, 0.26, 2.45);
  if (kind === 'marsh' || kind === 'wetland' || kind === 'sunken' || kind === 'lotus') {
    for (let i = 0; i < 19; i++) {
      const x = Math.cos(i * 7) * 1.4,
        z = Math.sin(i * 4) * 0.73;
      if (kind === 'sunken') {
        m.post(0x735640, x, 0.49, z, 0.07, 0.92);
        m.oval(0x68ac47, x, 0.98, z, 0.59, 0.56, 0.56);
      } else {
        m.oval(kind === 'lotus' ? 0x4b9135 : 0x5f8227, x, 0.155, z, 0.46, 0.14, 0.37);
        m.oval(i % 2 ? 0xffc9ce : ivory, x, 0.28, z, 0.18, 0.2, 0.18);
      }
    }
    if (kind !== 'lotus' && kind !== 'sunken') {
      for (let j = -8; j <= 8; j++)
        m.box(j % 2 ? 0xba824f : 0xce945e, j * 0.209, 0.28, Math.sin(j * 0.32) * 0.57, 0.2, 0.093, 0.6);
      for (const s of sides)
        for (let j = -1; j <= 1; j++)
          m.part(rock, 0x516c41, s * (1.38 + 0.22 * j), 0.26, j * 0.23 - 0.53, 0.51, 0.44, 0.54);
    }
  } else if (kind === 'islands') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.27,
        z = i === 0 ? 0.45 : -0.18;
      m.part(rock, 0xb6a788, x, 0.32, z, 1.45, 0.73, 0.95);
      tree(m, x, 0.49, z, 0.89 + 0.23 * i, 0x267342);
    }
  } else if (kind === 'geyser') {
    for (let j = -2; j <= 2; j++) {
      m.part(rock, 0x90958c, j * 0.49, 0.31, Math.sin(j * 2) * 0.63, 1.03, 0.67, 0.77);
      m.oval(0xb3edfc, j * 0.19, 1.58, 0, 0.41, 3.3 - 0.39 * Math.abs(j), 0.42).rotation.z = -j * 0.145;
    }
  } else if (kind === 'dam') {
    for (let i = -4; i <= 4; i++) {
      m.box(0x8c918d, i * 0.42, 0.77, 0, 0.41, 1.48, 0.93).rotation.x = -0.25;
      m.box(0xc4c2b5, i * 0.42, 1.5, -0.16, 0.42, 0.16, 0.81);
      if (Math.abs(i) < 2) m.box(0x80dcec, i * 0.42, 0.73, 0.48, 0.28, 1.51, 0.085).rotation.x = -0.25;
    }
  } else {
    for (let i = -3; i <= 3; i++) {
      const h = kind === 'pillar' ? (i === 0 ? 4.2 : 0.31) : 2.13 + 0.39 * Math.cos(i * 1.8);
      m.part(rock, i % 2 ? 0x767774 : 0x595f61, i * 0.46, h * 0.46, Math.sin(i) * 0.15, 1.09, h * 1.17, 1.68);
    }
    if (kind === 'cave') {
      m.oval(0x2d2932, 0, 0.62, 0.72, 1.58, 1.87, 0.47);
      for (let i = -2; i <= 2; i++)
        m.part(cone, 0xb1a894, i * 0.37, 1.48, 0.88, 0.32, 0.46 + 0.17 * Math.cos(i * 3), 0.36).rotation.x =
          Math.PI;
    }
  }
  return m;
}

export function symbol(
  kind: 'windmill' | 'tower' | 'flag' | 'torch' | 'daruma' | 'memorial' | 'dome' | 'sazaedo',
) {
  const m = new Model();
  m.post(0x918475, 0, 0.12, 0, 2.25, 0.24);
  if (kind === 'windmill') {
    m.part(slope, ivory, 0, 1.21, 0, 1.79, 2.2, 1.79);
    m.part(cone, 0xb53b25, 0, 2.65, 0, 1.62, 0.86, 1.62);
    for (let j = 0; j < 4; j++) {
      const a = (j + 0.5) * Math.PI * 0.5;
      m.box(0x9d6035, Math.sin(a) * 0.81, 2.25 + Math.cos(a) * 0.81, 0.87, 0.23, 1.67, 0.12).rotation.z = -a;
    }
    m.oval(0xf1be54, 0, 2.25, 0.94, 0.41, 0.41, 0.26);
  } else if (kind === 'tower' || kind === 'sazaedo') {
    const pagoda = kind === 'sazaedo';
    m.post(pagoda ? 0x8d522c : ivory, 0, 1.73, 0, pagoda ? 1.58 : 0.42, 3.38);
    for (let i = 0; i < 3; i++)
      m.post(pagoda ? 0x4c4a49 : glass, 0, 1.26 + i * 1.04, 0, pagoda ? 2.21 : i === 2 ? 1.64 : 0.5, 0.21);
    if (pagoda) {
      for (let j = 0; j < 32; j++)
        m.box(
          0xdd9e62,
          0.83 * Math.cos(j * 0.43),
          0.31 + j * 0.088,
          0.83 * Math.sin(j * 0.43),
          0.37,
          0.12,
          0.27,
        ).rotation.y = -j * 0.43;
    } else {
      m.post(0xbfdde8, 0, 3.51, 0, 1.49, 0.21);
      m.post(0x645650, 0, 3.91, 0, 0.06, 0.81);
      for (const s of sides) m.box(0x85898b, s * 0.51, 0.27, s * 0.55, 0.28, 0.33, 0.25);
    }
    m.part(cone, 0x384354, 0, 3.76, 0, 2.04, 0.55, 2.04);
  } else if (kind === 'daruma') {
    m.oval(0xc73729, 0, 1.25, 0, 2.34, 2.39, 2.11);
    m.oval(ivory, 0, 1.49, 0.711, 1.79, 1.44, 0.79);
    for (const s of sides) {
      m.oval(0x221e1b, s * 0.36, 1.55, 1.08, 0.165, 0.18, 0.09);
      m.box(0x302523, s * 0.34, 1.78, 1.033, 0.47, 0.092, 0.083).rotation.z = s * 0.23;
    }
    m.box(0xb63826, 0, 1.18, 1.073, 0.49, 0.08, 0.04);
  } else if (kind === 'dome') {
    m.oval(ivory, 0, 0.99, 0, 3.26, 1.61, 2.54);
    m.oval(0x4982a7, 0, 0.71, 0, 3.34, 0.63, 2.62);
    m.box(glass, 0, 0.42, 1.09, 0.75, 0.74, 0.22);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      m.box(0xbde5ed, 1.64 * Math.sin(a), 0.73, 1.29 * Math.cos(a), 0.18, 0.19, 0.08).rotation.y = a;
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const h = 3.4 - i * 0.66;
      const c = kind === 'flag' ? ivory : kind === 'torch' ? 0xba7635 : 0x716a61;
      m.box(c, i * 0.63, h / 2, i * 0.224, 0.54, h, kind === 'flag' ? 0.097 : 0.53);
      if (kind === 'flag') m.oval(0xb62d25, i * 0.63, h - 0.41, i * 0.224 + 0.07, 0.35, 0.37, 0.061);
      if (kind === 'torch') m.oval(0xff9d26, i * 0.63, h, i * 0.224, 0.49, 0.69, 0.45);
    }
  }
  return m;
}
