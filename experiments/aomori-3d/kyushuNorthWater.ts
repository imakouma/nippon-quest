import { CylinderGeometry, DodecahedronGeometry, TorusGeometry, SphereGeometry } from 'three';
import { Model, sides, silver, ivory, slate } from './model';

const tuff = new DodecahedronGeometry(0.5);
const cone = new CylinderGeometry(0.248, 0.5, 1, 16);
const rim = new TorusGeometry(0.39, 0.086, 8, 24).rotateX(Math.PI / 2);
const halfArc = new TorusGeometry(0.5, 0.07, 6, 20, Math.PI);
const stone = 0x928372,
  water = 0x62b8bf;

function mist(m: Model, x: number, y: number, z: number, scale: number) {
  for (let i = 0; i < 5; i++) {
    const w = scale * (0.136 + i * 0.039);
    m.oval(
      i % 2 ? 0xd2d8cf : 0xf2f0df,
      x + scale * (0.06 * Math.cos(i * 1.67) + 0.036 * i),
      y + (i * 0.115 + 0.059) * scale,
      z + 0.024 * i,
      w,
      w * 1.254,
      w,
    );
  }
}

export function aso(kind: 'crater' | 'grass' | 'komezuka' | 'unzen') {
  const m = new Model(),
    green = kind === 'grass' || kind === 'komezuka';
  const top = kind === 'grass' ? 0.837 : 1.419;
  m.part(cone, green ? 0x6d9134 : 0x7f7663, 0, top * 0.468, 0, 5.27, top * 0.918, 3.77);
  m.part(cone, green ? 0x99b947 : 0x968873, 0, top * 0.536, 0, 5.176, top * 0.962, 3.63);
  m.part(rim, green ? 0x89ae3a : 0xada285, 0, top, -0.012, 2.806, 1.771, 1.946);
  m.oval(
    green ? 0x638630 : kind === 'crater' ? 0x6ccabe : 0x666357,
    0,
    top - 0.044,
    0,
    2.064,
    0.121,
    1.457,
  ).name = 'crater';
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      r = 1 + (i % 3) * 0.029;
    if (!green) {
      m.part(
        tuff,
        i % 3 ? 0x78695d : 0xc8aa77,
        1.169 * Math.sin(a),
        top + 0.061,
        0.818 * Math.cos(a),
        0.377,
        0.161 + 0.13 * (i % 3),
        0.324,
      );
      m.beam(
        i % 2 ? 0x776c63 : 0xb69974,
        [r * 1.23 * Math.sin(a), top, 0.94 * Math.cos(a)],
        [r * 2.497 * Math.sin(a), 0.18, 1.79 * Math.cos(a)],
        0.097,
      );
    } else if (kind === 'komezuka') {
      // Low pasture around the smooth, sunken summit of the cone.
      m.oval(
        i % 2 ? 0x739637 : 0x81a841,
        2.446 * Math.sin(a),
        0.094,
        1.751 * Math.cos(a),
        0.984,
        0.313,
        0.64,
      );
    } else
      m.oval(
        i % 2 ? 0x7c9e3b : 0x92b647,
        2.089 * Math.sin(a),
        0.194,
        1.436 * Math.cos(a),
        0.656,
        0.573,
        0.622,
      );
  }
  if (kind === 'crater') {
    mist(m, -0.412, top, -0.19, 1.327);
    mist(m, 0.143, top, -0.139, 1.806);
  } else if (kind === 'grass') m.oval(0x6faab4, 0.354, top + 0.008, 0.037, 0.933, 0.08, 0.687);
  return m;
}

export function jigoku(kind: 'sea' | 'blood' | 'unzen' | 'kannawa') {
  const m = new Model(),
    dry = kind === 'unzen',
    town = kind === 'kannawa';
  m.oval(dry ? 0xc3b492 : 0x839b55, 0, 0.096, 0, 4.901, 0.25, 3.208);
  if (town) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.811,
        z = i % 2 ? 0.561 : -0.39,
        y = i % 2 ? 0.404 : 0.632;
      m.box(i % 2 ? 0xd7ad76 : 0xeccf9c, x, y, z, 0.994, y * 2, 0.965);
      for (const s of sides)
        m.box(slate, x, y * 2 + 0.093, z + s * 0.25, 1.098, 0.082, 0.643).rotation.x = s * 0.399;
      m.post(0x756552, x - 0.2, y * 2 + 0.264, z, 0.178, 0.911);
      mist(m, x - 0.2, y * 2 + 0.706, z, 1.441 + 0.347 * (i % 3));
    }
    return m;
  }
  const red = kind === 'blood';
  m.oval(red ? 0xc74f2b : dry ? 0xbbb18e : 0x18aec3, 0, 0.187, 0, 4.077, 0.205, 2.454).name = 'spring';
  m.oval(red ? 0xe47343 : dry ? 0x9d9481 : 0x56d8dd, 0.122, 0.265, 0.057, 2.846, 0.059, 1.544);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    m.part(
      tuff,
      i % 3 ? stone : 0x6e6355,
      1.961 * Math.cos(a),
      0.245,
      1.227 * Math.sin(a),
      0.683,
      0.367 + (i % 4) * 0.061,
      0.563,
    ).rotation.y = a;
  }
  for (let i = 0; i < 3; i++) mist(m, i - 1.083, 0.28, -0.24 - (i % 2) * 0.23, 1.071 + 0.448 * (i % 2));
  if (!dry) {
    for (const s of sides) {
      m.post(0x91553b, s * 1.327, 0.496, -0.976, 0.105, 0.944);
      m.box(0x685137, s * 1.327, 0.872, -0.976, 0.092, 0.091, 0.87);
    }
    for (const h of [0.665, 0.926]) m.box(0xbb6133, 0, h, -0.913, 2.957, 0.086, 0.128);
  }
  return m;
}

export function stoneBridge(n: number, jet = false) {
  const m = new Model(),
    w = 4.813,
    span = w / n;
  m.box(water, 0, 0.056, 0, w + 0.564, 0.113, 1.863);
  const y = 0.319 + Math.min(1.188, span * 0.502);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + span * (i + 0.5);
    m.part(halfArc, stone, x, 0.171, 0, span, 2 * (y - 0.308), 6.768).name = 'stoneArch';
    for (let k = -4; k <= 4; k++) {
      const dx = k / 9;
      const h = 0.158 + (y - 0.331) * (1 - Math.sqrt(1 - 4 * dx * dx));
      m.box((k + i) % 2 ? 0xb1a38e : 0xa59988, x + dx * span, y - h / 2, 0, span / 9 + 0.009, h, 0.742);
    }
  }
  m.box(0xb0a390, 0, y + 0.038, 0, w + 0.196, 0.147, 0.958);
  for (let i = 0; i <= n; i++) m.box(stone, -w / 2 + i * span, 0.286, 0, 0.194, 0.417, 0.808);
  for (const s of sides) {
    m.box(0x897b69, 0, y + 0.367, 0.429 * s, w + 0.156, 0.084, 0.083);
    for (let i = -6; i <= 6; i++) m.box(stone, 0.392 * i, y + 0.243, 0.425 * s, 0.067, 0.261, 0.078);
    if (jet) {
      const plume = new Model();
      plume.name = 'waterJet';
      m.add(plume);
      for (let j = 0; j < 9; j++)
        plume.beam(
          j % 2 ? 0xe0f4ef : 0x93dadd,
          [0, y - 0.133 - (y - 0.235) * (j / 9) ** 2, s * (0.443 + 0.154 * j)],
          [0, y - 0.133 - (y - 0.235) * ((j + 1) / 9) ** 2, s * (0.597 + 0.154 * j)],
          0.197,
        );
      m.oval(ivory, 0, 0.136, 1.796 * s, 0.483, 0.123, 0.37);
      m.box(water, 0, 0.054, s * 1.424, 1.282, 0.108, 1.239);
    }
  }
  return m.bridgeEnds(w / 2 + 0.098, y + 0.111, 0.958);
}

export function liftBridge() {
  const m = new Model(),
    red = 0xc74127;
  m.box(water, 0, 0.048, 0, 5.29, 0.096, 1.672);
  for (const s of sides) {
    const x = 1.117 * s;
    m.box(0x877869, x, 0.289, 0, 0.566, 0.577, 1.098);
    m.box(red, s * 1.854, 0.524, 0, 1.417, 0.152, 0.97);
    const frame = new Model();
    frame.name = 'liftTower';
    frame.position.x = x;
    m.add(frame);
    for (const t of sides) {
      for (const u of sides) frame.box(red, u * 0.177, 1.616, t * 0.434, 0.091, 2.126, 0.089);
      for (let i = 0; i < 5; i++)
        frame.beam(
          red,
          [i % 2 ? 0.177 : -0.177, i * 0.391 + 0.563, t * 0.434],
          [i % 2 ? -0.177 : 0.177, i * 0.391 + 0.948, t * 0.434],
          0.061,
        );
      m.box(slate, x * 0.79, 2.091, t * 0.4, 0.02, 0.91, 0.02);
    }
    frame.box(red, 0, 2.661, 0, 0.591, 0.139, 1.076);
    frame.box(silver, 0, 2.419, 0, 0.542, 0.317, 0.721);
  }
  // Lower the central deck and its trusses together between the lift towers.
  const deck = new Model();
  deck.position.y = 0.524 - 1.373;
  m.add(deck);
  deck.box(red, 0, 1.373, 0, 2.31, 0.152, 0.97);
  for (const t of sides) {
    deck.box(red, 0, 1.714, t * 0.441, 2.108, 0.082, 0.072);
    for (let i = 0; i < 8; i++)
      deck.beam(
        red,
        [-1 + i * 0.25, i % 2 ? 1.714 : 1.414, t * 0.441],
        [-0.75 + i * 0.25, i % 2 ? 1.414 : 1.714, t * 0.441],
        0.056,
      );
  }
  return m.bridgeEnds(2.56, 0.6, 0.97);
}

export function citrusStop(berry: boolean) {
  const m = new Model();
  m.box(0xbcb29d, 0, 0.078, 0, 3.086, 0.156, 1.967);
  m.part(
    new SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.602),
    berry ? 0xd63c34 : 0xf39427,
    0,
    0.476,
    0,
    2.572,
    3.436,
    1.949,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    m.oval(0x4f8a42, 0.366 * Math.sin(a), 2.104, 0.274 * Math.cos(a), 0.936, 0.173, 0.415).rotation.y =
      a - Math.PI / 2;
  }
  m.post(0x598340, 0, 2.321, 0, 0.197, 0.449);
  m.box(0x394850, 0, 0.768, 0.875, 1.512, 1.286, 0.234);
  m.oval(0x394850, 0, 1.338, 0.829, 1.514, 0.528, 0.256);
  m.box(0xd3a051, 0, 0.494, 1.005, 1.245, 0.116, 0.277);
  if (berry)
    for (const s of sides)
      for (let i = 0; i < 5; i++)
        m.oval(
          0xfdd68a,
          s * (i < 3 ? 1.037 : 0.319),
          i < 3 ? 0.512 + i * 0.291 : 1.726 + (i - 3) * 0.174,
          i < 3 ? 0.61 : 0.642 - (i - 3) * 0.145,
          0.096,
          0.142,
          0.081,
        );
  return m;
}
