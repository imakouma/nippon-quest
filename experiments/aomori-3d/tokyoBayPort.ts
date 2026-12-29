import { CylinderGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const red = 0xa0442e,
  gold = 0xfbb84c;
const hip = new CylinderGeometry(0.32, 0.707, 1, 4).rotateY(Math.PI / 4);
const drum = new CylinderGeometry(0.5, 0.35, 1, 12);
const rim = new TorusGeometry(1, 0.044, 5, 32);

export function sailingShip(steam = false) {
  const m = new Model();
  m.oval(0x348caa, 0, 0.06, 0, 5.24, 0.16, 1.82);
  const hull: [number, number][] = [
    [-2.3, -0.32],
    [-1.91, -0.55],
    [1.62, -0.54],
    [2.65, 0],
    [1.62, 0.54],
    [-1.91, 0.55],
    [-2.3, 0.32],
  ];
  m.deck(steam ? 0x933d32 : slate, hull, 0.12, 0.29);
  m.deck(steam ? 0x5f6a73 : ivory, hull, 0.41, 0.34);
  m.deck(0xbb9058, hull, 0.75, 0.044);
  for (const sign of sides) {
    for (let i = -8; i <= 7; i++) m.box(slate, i * 0.212, 0.593, sign * 0.547, 0.091, 0.104, 0.025);
    m.box(silver, -0.09, 0.88, sign * 0.49, 3.73, 0.042, 0.042);
    for (let i = -5; i <= 4; i++) m.post(ivory, i * 0.345, 0.846, sign * 0.49, 0.027, 0.14);
  }
  m.box(steam ? slate : ivory, 0, 0.99, 0, 2.15, 0.4, 0.68);
  if (steam) {
    for (const s of sides) {
      m.post(0x444849, s * 0.425, 1.56, 0, 0.42, 0.94);
      m.post(0x242a2e, s * 0.425, 1.98, 0, 0.47, 0.15);
      m.post(slate, 1.56 * s, 1.05, 0, 0.72, 0.56);
      m.beam(0x434852, [1.56 * s, 1.18, 0], [2.44 * s, 1.364, 0], 0.12);
      m.post(slate, s * 0.91, 1.91, 0, 0.074, 1.82);
      m.post(silver, s * 0.91, 2.39, 0, 0.39, 0.17);
    }
  } else
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.98,
        h = i === 0 || i === 3 ? 2.62 : 3.08;
      m.post(0x987142, x, (h + 0.78) * 0.5, 0, 0.067, h - 0.78);
      for (const sign of sides) m.beam(0x715538, [x, h, 0], [x + sign * 0.38, 0.81, sign * 0.46], 0.018);
      for (let j = 0; j < 3; j++) {
        const y = h - 0.21 - j * 0.454,
          w = 0.58 + j * 0.105;
        m.box(0xb08a4d, x, y, 0, w + 0.11, 0.035, 0.045);
        m.oval(ivory, x, y - 0.171, 0.047, w, 0.38, 0.24);
      }
    }
  m.box(0xd94735, steam ? -1.05 : -1.61, steam ? 2.73 : 2.54, 0, 0.3, 0.16, 0.04);
  return m;
}

export function warehouse() {
  const m = new Model();
  m.box(0xbfa994, 0, 0.072, 0, 4.96, 0.145, 2.92);
  for (const z of [-0.77, 0.77]) {
    m.box(red, 0, 0.83, z, 4.69, 1.42, 1.01);
    for (const s of sides) {
      m.box(slate, 0, 1.73, z + 0.296 * s, 4.91, 0.089, 0.771).rotation.x = s * 0.606;
      m.box(0xc67d54, 0, 0.86, z + s * 0.518, 4.71, 0.055, 0.08);
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.345;
        m.box(0x70382a, x + 0.14, 0.81, z + 0.513 * s, 0.063, 1.39, 0.066);
        for (const y of [0.52, 1.18]) m.box(glass, x, y, z + 0.52 * s, 0.182, 0.357, 0.05);
      }
    }
    for (const x of [-1.94, -1.29, 1.29, 1.94]) m.box(0x794334, x, 1.95, z, 0.152, 0.56, 0.147);
    m.box(0x343d46, 0, 0.84, z + 0.679, 4.72, 0.071, 0.38);
    for (let i = -6; i <= 6; i++) m.post(slate, i * 0.369, 0.76, z + 0.84, 0.036, 1.33);
    m.box(0x5f6970, 0, 1.14, z + 0.84, 4.7, 0.043, 0.046);
  }
  return m;
}

export function terminal(kind: 'pier' | 'airport' | 'market' | 'expo' | 'tv') {
  const m = new Model();
  const pier = kind === 'pier';
  m.box(pier ? 0x3197a8 : 0xb0aca5, 0, 0.09, 0, 4.72, 0.18, 2.56);
  if (kind === 'expo') {
    const cap = new CylinderGeometry(Math.SQRT1_2, 0.313, 1, 4).rotateY(Math.PI / 4);
    for (const s of sides)
      for (const z of sides) {
        m.box(0x6b727b, s, 0.93, z * 0.68, 0.79, 1.6, 0.81);
        m.part(cap, 0x929bab, s, 1.96, z * 0.68, 1.96, 1.25, 1.3);
        m.box(ivory, s, 2.63, z * 0.68, 1.966, 0.14, 1.34);
        m.box(slate, s, 2.71, z * 0.68, 1.6, 0.08, 1.08);
        for (let i = -3; i <= 3; i++) m.box(silver, s + i * 0.186, 2.195, z * 1.24, 0.124, 0.39, 0.08);
      }
  } else if (kind === 'tv') {
    for (const s of sides) {
      m.box(0x748895, s * 1.72, 1.64, 0, 0.986, 3.1, 1.46);
      for (let i = 0; i < 9; i++) m.box(0xbac6c8, s * 1.72, 0.4 + i * 0.33, 0, 1.01, 0.109, 1.5);
      for (let j = 0; j < 4; j++) {
        m.box(silver, 0, 0.81 + j * 0.734, s * 0.47, 4, 0.233, 0.37);
        m.box(glass, 0, 0.81 + j * 0.734, s * 0.663, 4, 0.125, 0.036);
      }
      m.box(silver, s * 0.7, 1.79, 0, 0.12, 2.81, 1.4);
    }
    m.oval(silver, 0.393, 2.45, 0.61, 1.49, 1.49, 1.49);
    for (let j = -3; j <= 3; j++)
      m.post(0x82929e, 0.393, 2.45 + j * 0.2, 0.61, 1.51 * Math.sqrt(1 - (j * j) / 14), 0.032);
  } else {
    const h = pier ? 0.56 : 1.06;
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.223,
        y = h + (pier ? 0.32 * Math.sin(2 * x) : 0.11 * Math.cos(3 * x));
      m.box(0x456e83, x, y * 0.5 + 0.16, 0, 0.224, y, 1.43);
      m.box(pier ? 0xb88550 : ivory, x, y + 0.18, 0, 0.228, 0.11, 1.78);
      if (pier) m.box(0x8fab55, x, y + 0.24, 0.29, 0.224, 0.02, 0.608);
      for (const s of sides) m.box(silver, x, y * 0.5 + 0.16, s * 0.73, 0.04, y, 0.06);
    }
    if (kind === 'market') {
      for (let i = -5; i <= 5; i++) m.box(ivory, i * 0.346, 0.44, 0.8, 0.29, 0.56, 0.137);
    }
    if (kind === 'airport') {
      m.post(ivory, -1.57, 1.36, -0.43, 0.43, 2.7);
      m.part(drum, glass, -1.57, 2.58, -0.43, 1, 0.56, 1);
      m.post(ivory, -1.57, 2.9, -0.43, 1.07, 0.12);
      m.oval(ivory, -1.57, 3.17, -0.43, 0.49, 0.52, 0.49);
      for (const x of [-0.95, 0.31, 1.58]) m.box(silver, x, 0.65, 0.97, 0.46, 0.37, 0.69);
    }
  }
  return m;
}

export function suspension(kind: 'rainbow' | 'path' | 'wind') {
  const m = new Model(),
    white = kind === 'rainbow',
    paint = white ? ivory : kind === 'wind' ? 0xbab9ae : 0x9b4134;
  m.box(0x368eaa, 0, 0.093, 0, 5.6, 0.18, 1.69);
  m.box(slate, 0, 0.81, 0, 5.38, 0.192, 0.82);
  if (white) m.box(silver, 0, 1.15, 0, 5.4, 0.114, 0.87);
  for (const s of sides) {
    const x = s * 1.49;
    m.box(0x78818b, x, 0.325, 0, 0.58, 0.53, 1.33);
    for (const y of [1.6, 2.6]) m.box(paint, x, y, 0, 0.164, 0.141, 1.21);
    for (const d of sides) {
      m.box(paint, x, 1.56, 0.54 * d, 0.16, 2.4, 0.142);
      m.beam(paint, [x, 2.62, 0.53 * d], [2.69 * s, 1.06, 0.49 * d], 0.054);
    }
    const cable = (i: number): [number, number, number] => [
      (i * 1.49) / 8,
      1.43 + 1.21 * (i / 8) ** 2,
      0.49 * s,
    ];
    for (let i = -8; i < 8; i++) {
      const p = cable(i);
      m.beam(paint, p, cable(i + 1), 0.055);
      m.beam(silver, p, [p[0], 0.91, p[2]], 0.024);
    }
  }
  return m.bridgeEnds(2.69, 0.906, 0.82);
}

export function wheel() {
  const m = new Model();
  m.box(0x989283, 0, 0.064, 0, 3.03, 0.128, 1.44);
  for (const s of sides) {
    m.part(rim, ivory, 0, 1.88, s * 0.163, 1.48, 1.48, 1);
    for (const x of sides) m.beam(0xcf452b, [0.856 * x, 0.12, s * 0.58], [0, 1.88, s * 0.29], 0.12);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = 1.48 * Math.cos(a),
      y = 1.88 + 1.48 * Math.sin(a);
    m.beam(silver, [0, 1.88, 0], [x, y, 0], 0.039);
    m.box([0xec6e4b, gold, 0x439ad1, 0x519974][i % 4]!, x, y - 0.11, 0, 0.255, 0.315, 0.51);
    m.box(glass, x, y - 0.08, 0, 0.269, 0.127, 0.52);
  }
  return m;
}

export function transport(kind: 'steam' | 'enoden' | 'takao' | 'oyama') {
  const m = new Model(),
    steam = kind === 'steam';
  for (const s of sides) {
    m.box(slate, 0, 0.079, s * 0.42, 4.71, 0.117, 0.09);
    for (let i = -2; i <= 2; i++) {
      m.post(0x2a292c, i * 0.716, 0.375, 0.46 * s, 0.578, 0.21).rotation.x = Math.PI / 2;
      m.post(silver, i * 0.716, 0.375, 0.576 * s, 0.25, 0.059).rotation.x = Math.PI / 2;
    }
  }
  m.box(slate, 0, 0.66, 0, 4.06, 0.254, 1.23);
  if (steam) {
    m.post(0x2c353a, 0.52, 1.18, 0, 0.952, 2.93).rotation.z = Math.PI / 2;
    m.post(slate, 1.55, 1.78, 0, 0.349, 0.78);
    m.post(slate, 1.55, 2.147, 0, 0.48, 0.139);
    m.box(slate, -1.36, 1.36, 0, 1.26, 1.28, 1.25);
    m.box(0x7c9aa0, -1.36, 1.57, 0, 0.792, 0.52, 1.277);
    m.box(0x23242b, -1.36, 2.024, 0, 1.48, 0.116, 1.46);
    for (const s of sides) m.box(silver, 0, 0.34, s * 0.645, 3.11, 0.083, 0.056);
  } else {
    const c = kind === 'enoden' ? 0x1c7157 : kind === 'takao' ? 0xd87c28 : 0x719158;
    m.box(c, 0, 1.27, 0, 3.96, 1.35, 1.32);
    m.box(0xffe4a3, 0, 1.46, 0, 3.99, 0.72, 1.349);
    m.box(0x838788, 0, 1.94, 0, 4.12, 0.18, 1.45);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++) m.box(glass, i * 0.428, 1.492, s * 0.682, 0.341, 0.47, 0.054);
      m.box(glass, 1.997 * s, 1.48, 0, 0.063, 0.495, 1.08);
      m.post(ivory, 2.02 * s, 1.02, 0, 0.198, 0.083).rotation.z = Math.PI / 2;
    }
  }
  return m;
}

export function gate(chinatown: boolean) {
  const m = new Model(),
    paint = chinatown ? 0xc4241e : 0xaf3821;
  const roof = chinatown ? 0x1e786a : slate;
  m.box(0x88827a, 0, 0.09, 0, 4.21, 0.18, 1.82);
  for (const s of sides) {
    for (const z of sides) {
      m.post(paint, s * 1.25, 1.23, z * 0.45, 0.29, 2.32);
      for (const y of [0.23, 1.93]) m.post(gold, s * 1.25, y, z * 0.45, 0.339, 0.131);
    }
    if (chinatown) m.part(hip, roof, s * 1.62, 2.41, 0, 1.03, 0.55, 1.24);
    else m.box(0x6b4e3a, s * 1.59, 1.09, 0, 0.71, 1.86, 0.918);
  }
  m.box(paint, 0, 2.02, 0, 3.82, 0.32, 1.26);
  m.box(gold, 0, 2.271, 0, 3.68, 0.18, 1.16);
  m.part(hip, roof, 0, 2.76, 0, chinatown ? 2.79 : 4.19, 0.776, 1.94);
  if (chinatown) {
    for (const s of sides) {
      m.box(0x265571, 0, 2.1, 0.665 * s, 1.31, 0.5, 0.12);
      for (const x of [-0.36, 0, 0.36]) m.box(gold, x, 2.1, 0.741 * s, 0.178, 0.26, 0.066);
    }
    for (const x of [-1, 0, 1]) m.post(gold, x, 3.21, 0, 0.13, 0.27);
  } else {
    m.oval(0xe73d25, 0, 1.21, 0, 1.27, 1.53, 1.29);
    for (const y of [0.49, 1.91]) m.post(0x312425, 0, y, 0, 0.74, 0.19);
    for (const s of sides) m.box(0x341f1f, 0, 1.24, 0.619 * s, 0.165, 0.83, 0.05);
  }
  return m;
}
