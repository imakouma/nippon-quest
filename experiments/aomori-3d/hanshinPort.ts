import { ConeGeometry, CylinderGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const red = 0xdb3727,
  bronze = 0x377467,
  sea = 0x328baa;
const hip = new CylinderGeometry(0.262, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const cap = new ConeGeometry(0.5, 1, 8);

// The two helical families of straight red tubes make the narrow waist.
export function portTower() {
  const m = new Model();
  m.post(0x9b9490, 0, 0.104, 0, 3.584, 0.208);
  m.post(ivory, 0, 0.486, 0, 2.414, 0.598);
  for (let i = 0; i < 2; i++) {
    m.post(glass, 0, 0.393 + 0.278 * i, 0, 2.459, 0.156);
    m.post(red, 0, 0.518 + 0.278 * i, 0, 2.611, 0.092);
  }
  m.post(0x702b2a, 0, 2.337, 0, 0.509, 3.716);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    for (const s of sides) {
      const b = a + s * Math.PI * 0.75;
      m.beam(
        red,
        [1.597 * Math.sin(a), 0.211, 1.597 * Math.cos(a)],
        [1.244 * Math.sin(b), 4.283, 1.244 * Math.cos(b)],
        0.079,
      ).name = 'lattice';
    }
  }
  for (let j = 1; j < 5; j++) {
    const t = j / 5,
      r = Math.hypot(
        1.597 * (1 - t) + 1.244 * t * Math.cos(0.75 * Math.PI),
        1.244 * t * Math.sin(0.75 * Math.PI),
      );
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * (i + 0.5)) / n;
      m.box(red, r * Math.sin(a), 0.211 + t * 4.072, r * Math.cos(a), r * 0.408, 0.059, 0.046).rotation.y = a;
    }
  }
  for (let j = 0; j < 4; j++) {
    const y = 3.557 + j * 0.31,
      d = 1.683 + 0.279 * j;
    m.post(0x334957, 0, y, 0, d, 0.308);
    m.post(j === 3 ? red : ivory, 0, y + 0.139, 0, d + 0.119, 0.078);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    m.box(red, 1.107 * Math.sin(a), 4.155, 1.107 * Math.cos(a), 0.083, 1.074, 0.119).rotation.y = a;
  }
  m.post(ivory, 0, 4.752, 0, 2.969, 0.142);
  m.post(red, 0, 4.866, 0, 3.01, 0.123);
  m.post(0x845448, 0, 4.985, 0, 0.934, 0.146);
  m.post(ivory, 0, 5.252, 0, 0.082, 0.529);
  return m;
}

export function strait(naruto: boolean) {
  const m = new Model();
  m.box(sea, 0, 0.071, 0, 7.216, 0.142, 1.971);
  const span = naruto ? 1.595 : 1.979,
    h = naruto ? 2.577 : 3.397;
  const paint = naruto ? 0x92aeb2 : 0xb4d3d1;
  const road = naruto ? 0.891 : 1.002;
  m.box(0x49606d, 0, road, 0, 7.17, 0.124, 0.916);
  for (const s of sides) {
    const x = s * span;
    m.box(0x737b7a, x, 0.268, 0, 0.625, 0.46, 1.513);
    for (const y of [0.588, h - 0.68, h - 0.133]) m.box(paint, x, y, 0, 0.182, 0.152, 1.126);
    for (const side of sides) {
      m.box(paint, x, (h + 0.265) / 2, 0.526 * side, 0.182, h - 0.265, 0.179);
      m.oval(red, x, h + 0.05, 0.526 * side, 0.076, 0.122, 0.076);
    }
    const z = 0.52 * s;
    m.box(paint, 0, road + 0.08, z, 7.164, 0.082, 0.055);
    m.box(paint, 0, road - 0.257, z, 7.164, 0.074, 0.059);
    for (let j = 0; j < 20; j++) {
      const xx = -3.558 + j * 0.3558;
      m.beam(paint, [xx, road - 0.252, z], [xx + 0.172, road, z], 0.041);
      m.beam(paint, [xx + 0.172, road, z], [xx + 0.3558, road - 0.252, z], 0.041);
    }
    const cable = (i: number): [number, number, number] => {
      const ratio = Math.abs(i) / 10;
      return [
        ratio <= 1 ? (span * i) / 10 : Math.sign(i) * (span + (3.563 - span) * (ratio - 1) * 2),
        ratio <= 1
          ? road + 0.431 + (h - road - 0.529) * ratio * ratio
          : road + 0.169 + (h - road - 0.267) * ((1.5 - ratio) * 2) ** 1.45,
        z,
      ];
    };
    for (let i = -15; i < 15; i++) {
      const p = cable(i);
      m.beam(ivory, p, cable(i + 1), 0.059);
      if (i !== -15 && Math.abs(i) !== 10) m.beam(silver, p, [p[0], road + 0.119, z], 0.031);
    }
  }
  if (naruto) {
    for (let j = 0; j < 25; j++) {
      const a = j * 0.449,
        r = 0.112 + 0.024 * j;
      m.box(
        ivory,
        Math.sin(a) * r,
        0.163,
        0.214 + Math.cos(a) * r,
        0.023 + 0.009 * j,
        0.026,
        0.042,
      ).rotation.y = a;
    }
  } else
    for (let i = -3; i <= 3; i++)
      m.box(0x83d7e1, i * 0.742, 0.153, Math.sin(i * 2) * 0.837, 0.312, 0.032, 0.066);
  return m.bridgeEnds(3.585, road + 0.062, 0.916);
}

export function maritime() {
  const m = new Model();
  m.box(0xb2b4a9, 0, 0.103, 0, 4.951, 0.206, 2.63);
  m.box(0x346d84, 0, 0.642, 0, 4.493, 0.908, 2.273);
  m.box(ivory, 0, 1.124, 0, 4.914, 0.121, 2.486);
  for (let i = -5; i <= 5; i++)
    for (const s of sides) m.box(silver, i * 0.412, 0.612, s * 1.145, 0.068, 0.867, 0.063);
  // White space-frame sails rise towards opposite corners of the waterfront.
  for (const s of sides) {
    const peak: [number, number, number] = [s * 2.199, s === 1 ? 3.24 : 2.749, -0.834 * s];
    for (let j = -5; j <= 5; j++) {
      m.beam(ivory, peak, [j * 0.432, 1.187, s * 0.987], 0.065);
      m.beam(ivory, peak, [-s * 2.174, 1.187, j * 0.207], 0.062);
    }
  }
  return m;
}

export function foreignHouse(kind: 'weathercock' | 'mint' | 'settlement') {
  const m = new Model(),
    wind = kind === 'weathercock',
    villa = kind === 'mint';
  const paint = wind ? 0xa44432 : villa ? 0x8cb69a : 0xffe7b4,
    roof = villa ? 0x734f41 : slate;
  const w = wind ? 3.6 : villa ? 4.01 : 4.377;
  m.box(0x9f9b94, 0, 0.11, 0, w + 0.438, 0.217, 2.477);
  m.box(paint, 0, 1.338, 0, w, 2.269, 1.937);
  m.part(hip, roof, 0, 2.748, 0, w + 0.321, 0.694, 2.265);
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const x = w * j * 0.191;
      for (const y of [0.766, 1.827]) {
        m.box(ivory, x, y, s * 0.986, 0.446, 0.747, 0.088);
        m.box(glass, x, y, s * 1.033, 0.347, 0.652, 0.035);
        m.box(ivory, x, y, s * 1.074, 0.038, 0.657, 0.037);
      }
      m.box(ivory, x, 1.766, s * 1.27, 0.083, 1.186, 0.085);
      if (!wind) m.box(ivory, x, 0.808, s * 1.27, 0.097, 1.08, 0.112);
    }
    m.box(ivory, 0, 1.281, s * 1.122, w + 0.083, 0.126, 0.495);
    m.box(roof, 0, 2.374, s * 1.12, w + 0.146, 0.099, 0.526);
    m.box(ivory, 0, 1.551, s * 1.271, w * 0.842, 0.069, 0.062);
  }
  if (wind) {
    m.post(paint, -1.065, 1.951, 0.931, 1.167, 3.494);
    m.part(cap, bronze, -1.065, 4.312, 0.931, 1.601, 1.384, 1.601);
    m.post(slate, -1.065, 5.122, 0.93, 0.046, 0.546);
    m.beam(slate, [-1.448, 5.351, 0.931], [-0.682, 5.351, 0.931], 0.057);
    m.oval(0x392d22, -1.05, 5.486, 0.931, 0.364, 0.241, 0.098);
    m.oval(0x392d22, -0.888, 5.636, 0.931, 0.143, 0.212, 0.112);
    m.box(0x392d22, -1.251, 5.583, 0.93, 0.202, 0.174, 0.098).rotation.z = -0.522;
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      m.box(
        glass,
        -1.065 + 0.587 * Math.sin(a),
        3.16,
        0.931 + 0.587 * Math.cos(a),
        0.236,
        0.562,
        0.055,
      ).rotation.y = a;
    }
  } else {
    m.box(0x784c2b, 0, 0.745, 1.062, 0.686, 1.099, 0.166);
    m.box(ivory, 0, 0.181, 1.406, 1.034, 0.105, 0.516);
  }
  return m;
}

export function gardens() {
  const m = new Model();
  for (let k = 0; k < 6; k++) {
    const z = 1.37 - k * 0.607,
      h = 0.258 + 0.409 * k;
    m.box(0xb5ab9c, 0, h / 2, z, 4.525, h, 0.639);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.651;
      m.box(0x4d783e, x, h + 0.052, z, 0.563, 0.11, 0.499);
      const tint = [0xffcf52, 0xf58c73, 0xfaf4d8, 0xbf83de][(k + i + 3) % 4]!;
      for (const s of sides) m.oval(tint, x + s * 0.099, h + 0.148, z + s * 0.052, 0.306, 0.115, 0.291);
    }
  }
  return m;
}
