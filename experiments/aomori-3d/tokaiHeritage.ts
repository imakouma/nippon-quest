import { CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const gold = 0xffbf32,
  timber = 0x6a3c27,
  cedar = 0xc58a48,
  ridge = 0x283d45;
const tapered = new CylinderGeometry(0.58, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const hip = new CylinderGeometry(0.28, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const gable = new ExtrudeGeometry(new Shape().moveTo(-0.5, 0).lineTo(0.5, 0).lineTo(0, 1).closePath(), {
  depth: 1,
  bevelEnabled: false,
}).translate(0, 0, -0.5);

function roof(m: Model, x: number, y: number, z: number, w: number, d: number, paint: number) {
  m.box(ridge, x, y, z, w, 0.091, d);
  m.part(hip, paint, x, y + 0.197, z, w, 0.345, d);
  m.box(paint, x, y + 0.407, z, w * 0.51, 0.11, 0.18);
  for (const side of sides)
    for (const edge of sides) {
      m.beam(
        paint,
        [x + side * w * 0.197, y + 0.38, z + edge * d * 0.19],
        [x + side * w * 0.501, y + 0.082, z + edge * d * 0.505],
        0.083,
      );
      m.beam(
        paint,
        [x + side * w * 0.28, y + 0.031, z + edge * d * 0.5],
        [x + side * w * 0.512, y + 0.127, z + edge * d * 0.5],
        0.088,
      );
    }
}

// Each storey has its own setbacks, plaster openings, gable and overhanging tiled roof.
export function keep(kind: 'nagoya' | 'gifu' | 'turret' | 'inuyama' | 'iga' | 'okazaki' | 'gujo' | 'ogaki') {
  const m = new Model();
  const nagoya = kind === 'nagoya',
    wood = kind === 'inuyama',
    dark = kind === 'gifu',
    small = kind === 'turret';
  const tiers = nagoya ? 5 : small ? 2 : ['ogaki', 'gujo'].includes(kind) ? 4 : 3;
  const tile = nagoya ? 0x387c71 : kind === 'okazaki' ? 0x44676a : slate;
  const foot = kind === 'iga' ? 1.36 : small ? 0.61 : dark ? 0.7 : 0.92;
  for (let i = 0; i < 4; i++) {
    const w = 4.12 - i * 0.21;
    m.box([0x7b7569, 0x938e7d, 0x817f79, 0x999383][i]!, 0, ((i + 0.5) * foot) / 4, 0, w, foot / 4, w * 0.773);
    for (const s of sides)
      for (let j = 0; j < 6; j++) {
        m.box(
          (j + i) % 3 ? 0xa69d8e : 0x706d65,
          ((j - 2.5) * w) / 6,
          (foot * (i + 0.5)) / 4,
          s * w * 0.387,
          w / 6 - 0.041,
          foot / 4 - 0.024,
          0.054,
        );
      }
  }
  for (let i = 0; i < tiers; i++) {
    const last = i === tiers - 1,
      base = foot + i * 0.91,
      w = 3.17 - i * (nagoya ? 0.413 : 0.49),
      d = w * 0.73;
    m.box(wood && i === 0 ? timber : ivory, 0, base + 0.357, 0, w, 0.724, d);
    m.box(dark || wood ? timber : ridge, 0, base + 0.074, 0, w + 0.065, 0.148, d + 0.055);
    for (const s of sides) {
      for (let j = -2; j <= 2; j++) {
        m.box(ridge, j * w * 0.178, base + 0.39, s * (d / 2 + 0.01), w * 0.088, 0.309, 0.045);
        m.box(wood ? cedar : ivory, j * w * 0.178, base + 0.39, s * (d / 2 + 0.04), 0.031, 0.332, 0.037);
      }
      for (let j = -1; j <= 1; j++)
        m.box(ridge, s * (w / 2 + 0.01), base + 0.38, j * d * 0.272, 0.048, 0.33, 0.143);
      if (last && (dark || wood || kind === 'gujo')) {
        m.box(timber, 0, base + 0.023, s * (d / 2 + 0.106), w + 0.356, 0.099, 0.316);
        m.box(0x974031, 0, base + 0.307, s * (d / 2 + 0.206), w + 0.356, 0.078, 0.074);
        for (let j = -4; j <= 4; j++)
          m.box(timber, (j * w) / 8, base + 0.157, s * (d / 2 + 0.206), 0.046, 0.265, 0.049);
      }
    }
    roof(m, 0, base + 0.683, 0, w + 0.53, d + 0.47, tile);
    if (last || i % 2 === 0)
      for (const s of sides) {
        const z = s * (d / 2 + 0.123);
        m.part(gable, ivory, 0, base + 0.691, z, w * 0.53, 0.426, 0.28);
        for (const j of sides)
          m.beam(tile, [0, base + 1.141, z], [j * w * 0.315, base + 0.673, z], 0.091, 0.388);
        m.box(gold, 0, base + 0.802, z + s * 0.155, 0.122, 0.135, 0.048);
      }
  }
  const y = foot + (tiers - 1) * 0.91 + 1.137;
  for (const s of sides) {
    const x = s * (3.7 - (tiers - 1) * (nagoya ? 0.413 : 0.49)) * 0.23;
    const paint = nagoya || dark ? gold : slate;
    m.oval(paint, x, y + 0.089, 0, 0.253, 0.246, 0.221);
    m.beam(paint, [x, y + 0.157, 0], [x + s * 0.163, y + 0.322, 0], 0.107);
    m.oval(paint, x + s * 0.172, y + 0.36, 0, 0.089, 0.23, 0.174).rotation.z = -s * 0.336;
  }
  return m;
}

export function cypress(kind: 'atsuta' | 'ise' | 'palace' | 'takayama') {
  const m = new Model();
  const palace = kind === 'palace',
    office = kind === 'takayama',
    outer = kind === 'ise';
  const paint = palace ? 0x397467 : office ? slate : outer ? 0x805438 : 0xa87943;
  const w = office ? 5.4 : palace ? 5.853 : outer ? 4.91 : 4.33;
  m.box(0xa39d8e, 0, 0.083, 0, w + 0.76, 0.166, 2.827);
  m.box(timber, 0, 0.384, 0, w, 0.22, 2.225);
  m.box(office || palace ? ivory : 0xdfab68, 0, 1.04, 0, w - 0.217, 1.106, 1.749);
  for (const s of sides) {
    for (let i = -4; i <= 4; i++) {
      m.box(office ? timber : cedar, i * w * 0.12, 0.911, s * 1.045, 0.113, 1.494, 0.111);
      m.box(timber, i * w * 0.108, 1.051, s * 0.88, 0.228, 0.619, 0.074);
      m.box(0xcd955c, i * w * 0.108, 1.051, s * 0.925, 0.029, 0.617, 0.028);
    }
    m.box(timber, 0, 1.505, s * 1.06, w + 0.28, 0.129, 0.146);
    for (let i = 0; i < 4; i++) m.box(cedar, 0, 0.094 + i * 0.104, s * (1.508 - i * 0.123), 1.52, 0.12, 0.26);
  }
  if (palace || office) {
    roof(m, 0, 1.57, 0, w + 0.636, 2.785, paint);
    roof(m, 0, 1.383, 1.064, 2.134, 1.413, paint);
    for (const s of sides) m.box(timber, s * 0.829, 0.897, 1.526, 0.103, 1.236, 0.12);
  } else {
    for (const s of sides) {
      m.box(paint, 0, 2.023, s * 0.697, w + 0.618, 0.295, 1.756).rotation.x = s * 0.535;
      m.box(gold, 0, 1.531, s * 1.467, w + 0.625, 0.062, 0.07);
      for (const edge of sides) {
        const x = s * (w / 2 + 0.207);
        m.beam(cedar, [x, 1.59, edge * 1.387], [x, 2.959, -edge * 0.704], 0.14);
        m.beam(gold, [x, 2.84, -edge * 0.522], [x, 2.967, -edge * 0.723], 0.166);
      }
    }
    m.box(timber, 0, 2.501, 0, w + 0.694, 0.24, 0.24);
    for (let i = -3; i <= 3; i++) {
      m.post(cedar, i * w * 0.117, 2.684, 0, 0.203, 1.104).rotation.x = Math.PI / 2;
      for (const s of sides)
        m.post(gold, i * w * 0.117, 2.684, 0.557 * s, 0.164, 0.05).rotation.x = Math.PI / 2;
    }
  }
  return m;
}

// A-frame thatch, layered timber joists, and the loft openings for the silkworm rooms.
export function gassho(kind: 'wada' | 'kanda' | 'nagase' | 'odo' | 'hut') {
  const m = new Model();
  const hut = kind === 'hut',
    wide = kind === 'wada',
    high = kind === 'nagase';
  const w = hut ? 2.16 : high ? 3.3 : 3.67,
    d = wide ? 4.58 : kind === 'kanda' ? 4.24 : 3.37;
  const rise = hut ? 1.67 : high ? 3.38 : wide ? 2.94 : 2.799;
  const thatch = wide ? 0xa98552 : high ? 0x765036 : 0x937046;
  m.box(0x85816a, 0, 0.097, 0, w + 0.236, 0.193, d + 0.234);
  m.box(timber, 0, 0.755, 0, w, 1.146, d);
  m.part(gable, 0x9e6238, 0, 1.308, 0, w, rise, d);
  for (const s of sides) {
    const z = s * (d / 2 + 0.031);
    for (let j = -3; j <= 3; j++) {
      m.box(j === 0 ? 0x332820 : glass, j * w * 0.132, 0.732, z, w * 0.116, j === 0 ? 1.132 : 0.769, 0.061);
      m.box(cedar, j * w * 0.132, 0.779, z + s * 0.047, 0.039, 0.789, 0.032);
      m.box(glass, s * (w / 2 + 0.02), 0.739, j * d * 0.133, 0.05, 0.745, d * 0.112);
    }
    for (let i = 0; i < (high ? 3 : 2); i++) {
      const h = 1.313 + i * rise * 0.242;
      m.box(0x412c24, 0, h, z, w * (1 - i * 0.242), 0.084, 0.094);
      for (const j of sides)
        m.box(0x312322, j * w * (0.181 - i * 0.042), h + rise * 0.115, z, w * 0.119, rise * 0.159, 0.098);
    }
    m.beam(thatch, [0, 1.306 + rise, 0], [s * w * 0.564, 1.043, 0], 0.34, d + 0.674);
    for (let i = -4; i <= 4; i++) {
      const rz = i * d * 0.124;
      m.beam(0xc09b67, [s * 0.138, 1.397 + rise, rz], [s * (w * 0.564 + 0.142), 1.141, rz], 0.041, 0.063);
    }
  }
  m.box(timber, 0, 1.463 + rise, 0, 0.334, 0.193, d + 0.893);
  return m;
}

export function castleWall(steps: number) {
  const m = new Model();
  for (let i = 0; i < steps; i++) {
    const edge = 4.32 - i * 0.38;
    m.part(tapered, i % 2 ? 0x78796c : 0x9b9282, 0, 0.24 + 0.447 * i, 0, edge, 0.48, edge * 0.66);
    for (let j = -3; j <= 3; j++)
      m.box(
        i % 2 ? 0x918c7b : 0x766e64,
        j * edge * 0.125,
        0.23 + 0.447 * i,
        edge * 0.302,
        edge * 0.114,
        0.299,
        0.093,
      ).rotation.x = -0.426;
  }
  m.box(0x77a942, 0, steps * 0.447 + 0.068, 0, 4.32 - steps * 0.38, 0.079, (4.32 - steps * 0.38) * 0.66);
  return m;
}

export function templeHall(kind: 'mieido' | 'nyoraido' | 'shohoji' | 'betsuin' | 'jimokuji') {
  const m = new Model();
  const pagoda = kind === 'shohoji',
    wings = kind === 'mieido',
    red = kind === 'jimokuji';
  const w = pagoda ? 3.24 : wings ? 5.73 : kind === 'nyoraido' ? 4.61 : red ? 4.39 : 5.13;
  const paint = red ? 0xb13824 : pagoda ? 0x793925 : timber;
  m.box(0x8d867b, 0, 0.19, 0, w + 0.761, 0.377, 2.874);
  m.box(paint, 0, 0.439, 0, w + 0.671, 0.124, 2.81);
  m.box(pagoda ? ivory : 0x805538, 0, 1.097, 0, w - 0.36, 1.22, 1.843);
  for (const s of sides) {
    for (let i = -4; i <= 4; i++) {
      const x = i * w * 0.12;
      m.post(paint, x, 1.083, s * 1.195, 0.108, 1.32);
      m.box(0xca9048, x, 1.596, s * 1.195, 0.225, 0.114, 0.232);
      if (i === 4) continue;
      const mid = x + w * 0.06;
      m.box(pagoda ? glass : 0x442e2d, mid, 1.041, s * 0.946, w * 0.116, 0.925, 0.067);
      for (let j = -1; j <= 1; j++) m.box(cedar, mid + j * w * 0.032, 1.041, s * 0.996, 0.031, 0.925, 0.04);
    }
    m.box(paint, 0, 1.699, s * 1.195, w + 0.556, 0.152, 0.178);
    m.box(gold, 0, 1.474, s * 1.299, 0.396, 0.212, 0.052);
  }
  for (let i = 0; i < 4; i++) m.box(0xb1a493, 0, i * 0.114 + 0.054, 1.751 - i * 0.136, 1.554, 0.124, 0.278);
  roof(m, 0, 1.797, 0, w + 0.982, 3.282, slate);
  if (pagoda) {
    m.box(ivory, 0, 2.422, 0, 2.497, 0.668, 1.74);
    for (const s of sides)
      for (let j = -2; j <= 2; j++) m.box(timber, j * 0.544, 2.397, s * 0.893, 0.247, 0.393, 0.072);
    roof(m, 0, 2.75, 0, 3.526, 2.628, slate);
    m.post(gold, 0, 3.352, 0, 0.158, 0.407);
  } else {
    const rise = wings ? 0.797 : 0.611;
    m.part(hip, slate, 0, 1.903 + rise / 2, 0, w + 0.63, rise, 2.978);
    m.box(ridge, 0, 1.94 + rise, 0, w * 0.527, 0.149, 0.225);
    if (wings || red) {
      m.part(gable, ivory, 0, 1.784, 1.207, 1.892, 0.757, 1.318);
      for (const s of sides) m.beam(slate, [0, 2.609, 1.207], [s * 1.137, 1.761, 1.207], 0.185, 1.475);
    }
  }
  return m;
}
