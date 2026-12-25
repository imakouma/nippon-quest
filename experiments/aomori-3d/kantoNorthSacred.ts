import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { glass, ivory, Model, sides, slate } from './model';

const hip = new CylinderGeometry(0.29, 0.707, 1, 4).rotateY(Math.PI / 4);
const stone = new DodecahedronGeometry(0.5);
const hex = new CylinderGeometry(0.05, 0.5, 1, 6);
const cone = new CylinderGeometry(0.29, 0.5, 1, 12);
const timber = 0x71422b,
  gold = 0xe9b752,
  vermilion = 0xc13d26;

function roof(m: Model, x: number, y: number, w: number, d: number, paint: number, trim: number) {
  m.box(trim, x, y, 0, w, 0.09, d);
  m.part(hip, paint, x, y + 0.26, 0, w + 0.08, 0.46, d + 0.08);
  m.box(paint, x, y + 0.52, 0, w * 0.47, 0.09, 0.14);
  for (const s of sides) {
    m.box(trim, x + s * w * 0.23, y + 0.56, 0, 0.1, 0.18, 0.18);
    for (const t of sides)
      m.beam(
        paint,
        [x + s * w * 0.31, y + 0.02, t * d * 0.5],
        [x + s * w * 0.52, y + 0.17, t * d * 0.5],
        0.1,
      );
  }
}

// The tower of Kōbuntei is set back from a single-storey wing and its open veranda.
export function pavilion(kind: 'koubun' | 'hexagon' | 'rinkou' | 'silk' | 'stable') {
  const m = new Model();
  const red = kind === 'hexagon';
  if (red) {
    for (let i = 0; i < 8; i++)
      m.part(
        stone,
        i % 2 ? 0x677176 : 0x837c74,
        Math.sin(i) * 1.25,
        0.2,
        Math.cos(i) * 0.84,
        1.23,
        0.92,
        1.13,
      );
    m.post(0xa72c19, 0, 0.65, 0, 2.75, 0.17);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        x = Math.sin(a),
        z = Math.cos(a);
      m.post(vermilion, x * 1.22, 1.46, z * 1.22, 0.145, 1.61);
      m.box(0xab3016, x * 0.96, 1.48, z * 0.96, 1.13, 1.43, 0.11).rotation.y = a;
      m.box(glass, x * 1.04, 1.5, z * 1.04, 0.74, 0.74, 0.045).rotation.y = a;
    }
    m.part(hex, slate, 0, 2.85, 0, 3.7, 1.36, 3.7);
    m.post(gold, 0, 3.66, 0, 0.125, 0.36);
    return m;
  }
  const stable = kind === 'stable',
    silk = kind === 'silk',
    villa = kind === 'koubun';
  m.box(0x91867a, 0, 0.11, 0, 4.2, 0.22, 2.13);
  const floors = stable ? 1 : villa ? 3 : 2;
  for (let i = 0; i < floors; i++) {
    const y = 0.22 + i * 0.96,
      x = villa && i > 0 ? -0.66 : 0,
      w = villa && i > 0 ? 1.65 : 3.62 - i * 0.42,
      d = 1.52 - i * 0.13;
    m.box(stable ? 0x996336 : 0xf1deb6, x, y + 0.47, 0, w, 0.94, d);
    m.box(timber, x, y + 0.04, 0, w + 0.27, 0.09, d + 0.34);
    const n = Math.round(w / 0.45);
    for (const s of sides) {
      const z = (s * d) / 2;
      for (let k = 0; k < n; k++) {
        const xx = x + w * ((k + 0.5) / n - 0.5);
        m.box(timber, xx, y + 0.48, z, w / n - 0.016, 0.72, 0.09);
        m.box(stable ? 0x392d29 : 0x618387, xx, y + 0.48, z + s * 0.052, w / n - 0.086, 0.56, 0.045);
        m.box(timber, xx, y + 0.48, z + s * 0.082, 0.024, 0.59, 0.021);
        if (!stable) m.box(0xffedc5, xx, y + 0.62, z + s * 0.077, w / n - 0.07, 0.038, 0.025);
      }
      for (let k = 0; k <= n; k++)
        m.box(timber, x + w * (k / n - 0.5), y + 0.47, z + s * 0.14, 0.044, 0.94, 0.054);
      m.box(timber, x, y + 0.28, z + s * 0.14, w + 0.15, 0.042, 0.056);
      for (const q of sides) m.box(timber, x + (s * w) / 2, y + 0.46, 0.34 * q, 0.072, 0.63, 0.47);
    }
    roof(m, x, y + 0.91, w + 0.55, d + 0.56, silk ? 0x657b82 : villa ? 0x504b41 : slate, timber);
  }
  if (stable)
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.56;
      m.oval(0xb5854b, x, 0.72, 0.93, 0.37, 0.36, 0.2);
      for (const s of sides) m.oval(0xe6bb80, x + s * 0.095, 0.73, 1, 0.127, 0.166, 0.09);
    }
  return m;
}

export function torii(kind: 'reef' | 'stone' | 'wood' | 'red' | 'river') {
  const m = new Model(),
    reef = kind === 'reef';
  const paint = reef ? 0xfff7e3 : kind === 'stone' ? 0xafa896 : kind === 'wood' ? 0x99603f : vermilion;
  const off = reef ? 0.53 : 0.17;
  if (reef || kind === 'river') {
    m.oval(0x299cab, 0, 0.07, 0, 4.4, 0.2, 2.05);
    for (let j = 0; j < 11; j++) {
      const x = Math.sin(j * 1.67) * 1.46,
        z = Math.cos(j * 2.79) * 0.43;
      m.part(stone, j % 2 ? 0x545754 : 0x787367, x, 0.28, z, 1.33, 0.59, 0.94);
      m.oval(0xbef5ec, x, 0.153, z + 0.42, 0.55, 0.05, 0.21);
    }
  } else m.box(0xb4aa99, 0, 0.08, 0, 3.35, 0.16, 1.1);
  for (const s of sides) {
    m.post(0x565653, s * 1.04, off + 0.15, 0, 0.39, 0.42);
    m.post(paint, s, off + 1.29, 0, 0.245, 2.55).rotation.z = s * 0.049;
    m.post(paint, s * 0.942, off + 2.43, 0, 0.36, 0.13);
    m.beam(slate, [s * 1.12, off + 2.71, 0], [s * 1.93, off + 2.84, 0], 0.14, 0.41);
    for (const t of sides) m.box(0xc4b7a3, s * 1.06, off + 0.035, t * 0.216, 0.46, 0.07, 0.19);
  }
  m.box(paint, 0, off + 1.92, 0, 2.99, 0.163, 0.18);
  m.box(paint, 0, off + 2.53, 0, 3.54, 0.214, 0.35);
  m.box(slate, 0, off + 2.71, 0, 2.3, 0.14, 0.41);
  m.box(paint, 0, off + 2.24, 0, 0.265, 0.52, 0.21);
  if (!reef) {
    m.box(gold, 0, off + 2.21, 0.139, 0.356, 0.5, 0.076);
    m.box(0x204143, 0, off + 2.21, 0.183, 0.269, 0.42, 0.039);
    for (let i = -4; i < 4; i++) {
      const p = (k: number): [number, number, number] => [k * 0.24, off + 1.44 + k * k * 0.017, 0.118];
      m.beam(0xd6b478, p(i), p(i + 1), 0.051);
      if (i % 2) m.box(ivory, i * 0.24, p(i)[1] - 0.096, 0.145, 0.083, 0.225, 0.031).rotation.z = 0.22;
    }
  }
  return m;
}

export function nikko(kind: 'gate' | 'five' | 'three' | 'spire') {
  const m = new Model(),
    gate = kind === 'gate',
    spire = kind === 'spire';
  m.box(0x8b8980, 0, 0.12, 0, gate ? 4.2 : 2.74, 0.24, 2.42);
  if (spire) {
    m.post(0x367c70, 0, 1.74, 0, 0.27, 3.3);
    for (let i = 0; i < 9; i++) m.post(0x528573, 0, 3 + i * 0.157, 0, 0.85 - i * 0.045, 0.063);
    for (const s of sides) {
      m.beam(0x527764, [s * 0.81, 0.24, s * 0.49], [0, 2.07, 0], 0.09);
      m.beam(0x527764, [s * 0.81, 0.24, -s * 0.49], [0, 2.07, 0], 0.09);
    }
    m.oval(gold, 0, 4.52, 0, 0.24, 0.5, 0.24);
    return m;
  }
  const floors = gate ? 2 : kind === 'five' ? 5 : 3;
  let y = 0.24;
  for (let j = 0; j < floors; j++) {
    const w = gate ? 3.12 - j * 0.28 : 1.78 - 0.135 * j,
      d = gate ? 1.65 : w,
      h = gate ? 1.28 : 0.77;
    if (!gate || j > 0) m.box(gate ? ivory : 0x913121, 0, y + h / 2, 0, w, h, d);
    for (const s of sides) {
      for (const t of sides) {
        const x = s * w * 0.47,
          z = t * d * 0.5;
        m.post(gate ? ivory : vermilion, x, y + h / 2, z, 0.167, h);
        m.post(gold, x, y + 0.09, z, 0.21, 0.085);
        if (gate) m.post(ivory, x * 0.46, y + h / 2, z, 0.174, h);
        if (!gate) m.box(vermilion, x, y + 0.23, 0, 0.08, 0.06, d + 0.4);
      }
      if (gate && j === 0) m.box(0x344543, s * 1.1, y + 0.63, 0, 0.65, 1.26, 1.32);
      const z = s * (d / 2 + 0.075);
      if (!gate || j > 0) {
        for (let i = -2; i <= 2; i++)
          m.box(i % 2 ? gold : 0x174044, i * w * 0.15, y + h * 0.49, z, w * 0.112, h * 0.47, 0.091);
        m.box(gate ? gold : vermilion, 0, y + 0.215, z + s * 0.14, w + 0.49, 0.073, 0.08);
      }
      m.box(0x214344, 0, y + h - 0.105, z, w + 0.37, 0.21, 0.16);
      for (let i = -5; i <= 5; i++)
        m.box(
          [gold, 0x35a789, 0xe8dfba, vermilion][(i + 5) % 4]!,
          i * w * 0.099,
          y + h - 0.095,
          z + 0.083 * s,
          w * 0.077,
          0.129,
          0.136,
        );
    }
    y += h;
    roof(m, 0, y, w + 1, d + 0.97, 0x263a44, gold);
    y += 0.4;
  }
  if (gate) {
    m.box(gold, 0, y - 0.87, 1.024, 0.49, 0.749, 0.079);
    m.box(0x193a45, 0, y - 0.87, 1.077, 0.378, 0.66, 0.054);
    for (const s of sides) m.beam(gold, [0, y + 0.065, 1.095], [s * 1.02, y - 0.396, 1.095], 0.089, 0.105);
  } else {
    m.post(0x685038, 0, y + 0.67, 0, 0.078, 1.26);
    for (let j = 0; j < 7; j++) m.post(gold, 0, y + 0.29 + j * 0.119, 0, 0.45 - j * 0.034, 0.038);
    m.oval(gold, 0, y + 1.33, 0, 0.166, 0.223, 0.166);
  }
  return m;
}

export function statue(kind: 'ushiku' | 'peace' | 'white' | 'ebisu' | 'tanuki') {
  const m = new Model(),
    tanuki = kind === 'tanuki',
    ebisu = kind === 'ebisu',
    dark = kind === 'ushiku';
  const body = tanuki
    ? 0x8e5832
    : ebisu
      ? 0xb47b37
      : dark
        ? 0x476c61
        : kind === 'peace'
          ? 0xafa895
          : 0xeeeae0;
  const trim = dark ? 0x263e3c : tanuki ? 0x3f3028 : ebisu ? 0x6e3e2a : 0xbcb39d;
  m.post(0x696764, 0, 0.14, 0, 2.12, 0.28);
  m.post(0xaaa492, 0, 0.33, 0, 1.86, 0.159);
  if (tanuki) {
    m.oval(body, 0, 1.19, 0, 1.56, 1.78, 1.19);
    m.oval(0xe9cb97, 0, 1.11, 0.345, 1.29, 1.39, 0.69);
    m.oval(body, 0, 2.07, 0, 1.5, 1.09, 1.14);
    for (const s of sides) {
      m.oval(trim, 0.294 * s, 2.14, 0.48, 0.56, 0.29, 0.19);
      m.oval(ivory, 0.273 * s, 2.15, 0.576, 0.115, 0.158, 0.076);
      m.oval(trim, s * 0.5, 0.51, 0.32, 0.55, 0.36, 0.67);
    }
    m.oval(trim, 0, 1.98, 0.58, 0.21, 0.177, 0.21);
    m.part(hex, 0xc8974c, 0, 2.63, 0, 2.21, 0.52, 1.8);
    return m;
  }
  m.part(cone, body, 0, 1.62, 0, 1.61, 2.47, 1.22);
  m.oval(body, 0, 2.68, 0, 1.324, 0.87, 0.88);
  m.oval(body, 0, 3.34, 0, 0.88, 1.07, 0.85);
  m.oval(trim, 0, 3.67, -0.042, 0.931, 0.603, 0.894);
  m.oval(trim, 0, 3.984, -0.025, 0.386, 0.409, 0.4);
  for (const s of sides) {
    m.oval(trim, s * 0.159, 3.399, 0.396, 0.132, 0.03, 0.042);
    m.oval(body, s * 0.43, 3.29, 0, 0.109, 0.32, 0.149);
    m.beam(body, [s * 0.47, 2.73, 0], [s * 0.644, 2.03, 0.211], 0.39);
    const y = s === 1 ? 2.77 : 1.74;
    m.beam(body, [s * 0.644, 2.03, 0.211], [s * 0.36, y, 0.525], 0.24);
    m.oval(body, s * 0.36, y, 0.52, 0.212, 0.364, 0.162);
    for (let j = 0; j < 3; j++)
      m.beam(trim, [s * 0.44, 2.55 - j * 0.342, 0.35], [0, 2.196 - j * 0.336, 0.483], 0.035);
  }
  if (ebisu) {
    m.beam(0x65412d, [0.56, 1.46, 0.49], [0.93, 4.41, 0.13], 0.055);
    m.oval(0xb34034, -0.54, 1.47, 0.572, 1.022, 0.524, 0.292).rotation.z = -0.39;
  }
  return m;
}
