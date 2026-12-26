import { CylinderGeometry } from 'three';
import { ivory, glass, Model, sides, slate } from './model';
import { roof } from './keijiTemples';
import { keep } from './tokaiHeritage';
import { sanctuary } from './fujiTemples';

const wood = 0x653821,
  light = 0xb57845,
  dark = 0x392727,
  red = 0xbc3825;
const hip = new CylinderGeometry(0.153, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

export function dogo() {
  const m = new Model();
  // Stagger the timber wings and keep the scarlet lantern visible over the main roof.
  const wing = (x: number, z: number, w: number, d: number, floors: number) => {
    const bays = Math.round(w / 0.427);
    for (let level = 0; level < floors; level++) {
      const y = level * 0.94;
      m.box(wood, x, y + 0.48, z, w, 0.96, d);
      for (const s of sides) {
        const front = z + s * (d * 0.5 + 0.039);
        for (let i = 0; i < bays; i++) {
          const pane = x + ((i - (bays - 1) * 0.5) * w) / bays;
          m.box(level === 0 ? dark : 0xf9d88d, pane, y + 0.49, front, (w / bays) * 0.803, 0.557, 0.058);
          m.box(wood, pane, y + 0.49, front + s * 0.041, 0.054, 0.623, 0.048);
        }
        m.box(dark, x, y + 0.104, front, w + 0.28, 0.108, 0.355);
        if (level > 0) {
          m.box(light, x, y + 0.365, front + s * 0.16, w + 0.162, 0.061, 0.063);
          for (let j = 0; j < 2 * bays; j++)
            m.box(
              wood,
              x + ((j + 0.5 - bays) * w) / (2 * bays),
              y + 0.248,
              front + s * 0.16,
              0.061,
              0.249,
              0.065,
            );
        }
      }
      roof(m, x, y + 0.868, z, w + 0.523, d + 0.51, level === floors - 1 ? 0.668 : 0.317);
    }
  };
  wing(-1.627, -0.293, 1.657, 1.981, 2);
  wing(1.692, -0.42, 1.669, 1.81, 2);
  wing(0, 0.083, 2.564, 2.269, 3);
  m.box(dark, 0, 0.489, 1.307, 1.271, 0.913, 0.512);
  m.box(0x293f5c, 0, 0.754, 1.578, 1.21, 0.372, 0.049);
  for (const s of sides) {
    m.post(light, s * 0.65, 0.491, 1.637, 0.108, 0.977);
    m.oval(red, s * 0.475, 0.719, 1.681, 0.199, 0.291, 0.217);
  }
  roof(m, 0, 0.969, 1.427, 1.846, 1.061, 0.389);
  m.box(dark, 0, 3.334, 0.083, 1.135, 0.187, 1.023);
  m.box(red, 0, 3.767, 0.083, 0.979, 0.821, 0.913).name = 'shinrokaku';
  for (const s of sides) for (const q of sides) m.post(dark, s * 0.48, 3.73, 0.083 + q * 0.433, 0.088, 0.853);
  roof(m, 0, 4.115, 0.083, 1.593, 1.467, 0.408);
  m.oval(ivory, 0, 4.703, 0.099, 0.473, 0.241, 0.253);
  m.beam(ivory, [0.161, 4.699, 0.1], [0.233, 4.956, 0.1], 0.104);
  m.box(0xe7ad47, 0.344, 4.944, 0.1, 0.239, 0.066, 0.053);
  return m;
}

export function matsuyama() {
  const m = keep('inuyama');
  const turret = keep('turret');
  turret.name = 'small-keep';
  turret.scale.setScalar(0.612);
  turret.position.set(-2.828, 0, 0.026);
  m.add(turret);
  m.box(0x968b7e, -1.946, 0.402, 1.172, 2.574, 0.803, 0.811);
  m.box(ivory, -1.946, 1.17, 1.172, 2.5, 0.752, 0.705);
  for (let i = 0; i < 6; i++) m.box(dark, -3.004 + i * 0.412, 1.259, 1.535, 0.138, 0.215, 0.036);
  roof(m, -1.946, 1.512, 1.172, 2.836, 1.083, 0.363);
  return m;
}

export function kotohira() {
  const m = new Model();
  const hall = sanctuary('takeda');
  hall.position.set(0, 1.253, -1.104);
  m.add(hall);
  m.box(0x8a8978, 0, 0.619, -1.037, 5.461, 1.256, 3.028);
  for (let i = 0; i < 11; i++) {
    const y = (i + 1) * 0.114,
      z = 2.215 - i * 0.187;
    m.box(i % 2 ? 0xbdb6a1 : 0xaea994, 0, y / 2, z, 2.085, y, 0.199).name = 'stone-stair';
    for (const s of sides) m.box(0x767565, s * 1.153, y / 2 + 0.118, z, 0.233, y + 0.245, 0.217);
  }
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      const x = s * (1.616 + 0.203 * j),
        z = 0.512 - j * 0.041;
      m.post(0x52452f, x, 1.609, z, 0.077, 0.992);
      m.oval(0x3a7548, x, 1.957, z, 0.678, 0.93 + j * 0.075, 0.78);
    }
    m.post(0x9f9485, s * 1.152, 1.852, 0.43, 0.22, 0.861);
    m.box(0xfbd786, s * 1.152, 2.217, 0.43, 0.334, 0.349, 0.324);
    m.part(hip, slate, s * 1.152, 2.474, 0.43, 0.563, 0.275, 0.551);
  }
  return m;
}

export function theatre(kind: 'kanamaru' | 'uchiko' | 'odeon' | 'puppet') {
  const m = new Model();
  const classic = kind === 'kanamaru' || kind === 'uchiko';
  const paint = kind === 'odeon' ? 0xe4d0b1 : kind === 'puppet' ? 0xaf4431 : 0xf3e6cc;
  m.box(paint, 0, 1.128, 0, 4.387, 2.256, 2.736);
  roof(m, 0, 2.2, 0, 4.827, 3.225, classic ? 0.729 : 0.379, classic ? slate : 0x794436);
  for (let i = -4; i <= 4; i++) {
    m.box(wood, i * 0.462, 1.608, 1.372, 0.382, 0.625, 0.058);
    m.box(0x271f1a, i * 0.462, 1.616, 1.413, 0.28, 0.535, 0.053);
    m.box(light, i * 0.462, 1.616, 1.446, 0.057, 0.541, 0.056);
    m.post(wood, i * 0.478, 0.59, 1.53, 0.1, 1.18);
    if (i < 4) m.box(i % 2 === 0 ? 0x2b384e : 0x343047, (i + 0.5) * 0.475, 0.768, 1.624, 0.445, 0.459, 0.048);
  }
  m.box(slate, 0, 1.154, 1.446, 4.728, 0.127, 0.795).rotation.x = 0.215;
  for (const s of sides) {
    m.box(dark, s * 1.656, 1.923, 1.657, 0.598, 1.896, 0.079);
    m.box(kind === 'uchiko' ? 0xf6ce93 : 0xc34227, s * 1.656, 1.932, 1.71, 0.48, 1.741, 0.052);
    for (let j = 0; j < 4; j++) m.oval(ivory, s * 1.656, 1.346 + 0.367 * j, 1.752, 0.196, 0.238, 0.047);
    m.oval(red, s * 0.976, 0.807, 1.836, 0.317, 0.527, 0.317);
  }
  return m;
}

export function clock(karakuri: boolean) {
  const m = new Model();
  m.box(karakuri ? red : 0xead9ac, 0, 1.36, 0, 1.77, 2.736, 1.674);
  for (let i = 0; i < 3; i++) {
    const y = i * 0.801 + 0.579;
    for (const s of sides) for (const q of sides) m.box(wood, s * 0.86, y, q * 0.839, 0.103, 0.913, 0.106);
    if (i < 2) for (let j = -1; j <= 1; j++) m.box(glass, j * 0.51, y, 0.848, 0.388, 0.429, 0.035);
    m.part(hip, slate, 0, y + 0.494, 0, 2.287, 0.347, 2.071);
  }
  roof(m, 0, 2.692, 0, 2.359, 2.208, 0.626);
  for (const s of sides) {
    m.oval(ivory, 0, 2.134, s * 0.882, 0.921, 0.921, 0.083);
    m.beam(dark, [0, 2.131, s * 0.94], [0.238, 2.297, s * 0.94], 0.048);
    m.beam(dark, [0, 2.131, s * 0.94], [-0.265, 2.405, s * 0.94], 0.042);
  }
  return m;
}

export function ryoma() {
  const m = new Model(),
    bronze = 0x386054;
  m.box(0x817966, 0, 0.189, 0, 1.729, 0.378, 1.47);
  m.box(0x9f9481, 0, 0.992, 0, 1.277, 1.322, 1.087);
  m.box(0x454b45, 0, 1.062, 0.552, 0.334, 0.742, 0.056);
  m.box(0x82796d, 0, 1.681, 0, 1.496, 0.212, 1.245);
  m.part(hip, bronze, 0, 2.297, 0, 0.99, 1.095, 0.779);
  m.box(bronze, 0, 2.976, 0, 0.818, 0.862, 0.547).name = 'ryoma';
  for (const s of sides) {
    m.oval(bronze, s * 0.259, 1.832, 0.079, 0.317, 0.153, 0.434);
    m.beam(bronze, [s * 0.381, 3.267, 0], [s * 0.466, 2.745, 0.171], 0.292, 0.498);
  }
  m.beam(0x2a5048, [0.462, 2.856, 0.319], [-0.177, 3.006, 0.351], 0.175);
  m.beam(0x2f5042, [-0.637, 2.064, -0.19], [-0.38, 2.905, 0.321], 0.073);
  m.oval(bronze, 0, 3.68, 0.01, 0.572, 0.679, 0.553);
  m.oval(0x29443c, 0, 3.867, -0.021, 0.68, 0.419, 0.599);
  m.oval(0x29443c, -0.116, 3.756, -0.238, 0.467, 0.438, 0.383);
  return m;
}
