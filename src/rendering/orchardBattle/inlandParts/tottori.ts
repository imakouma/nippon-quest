import {
  body,
  boots,
  crown,
  eye,
  face,
  model,
  p,
  path,
  shape,
  sides,
  sprout,
  twinHead,
  type Builders,
  type Model,
  PI,
  cos,
  sin,
} from './parts';

function pearKnight() {
  const m = model();
  const skin = body(m, p.sprout, [0, 0.876, 0], [0.706, 0.684, 0.67]);
  face(m, skin, 0.898, 0.241, 1, 'stern');
  boots(m, p.forest, 0.355, 0.869);
  for (let i = 0; i < 12; i++)
    m.ell(p.tan, 0.624 * sin((i * PI) / 6), 1.205, 0.588 * cos((i * PI) / 6), 0.021, 0.021, 0.022);
  m.rod(p.brown, [0, 1.48, 0], [0.067, 1.756, 0.022], 0.066, 0.053);
  sprout(m, 0.039, 1.603, 0, 1);
  m.part(14);
  m.rod(p.brown, [0.844, 0.017, 0.112], [0.844, 1.734, 0.112], 0.042);
  m.ell(p.green, 0.844, 1.813, 0.1, 0.096, 0.135, 0.094);
  m.part(13);
  for (const s of sides) m.ell(p.leaf, s * 0.65, 0.806, 0.076, 0.21, 0.135, 0.138, 0, 0, -s * 0.58);
  m.part(14);
  body(m, p.green, [-0.707, 0.73, 0.346], [0.302, 0.389, 0.099], 0.727);
  for (const s of sides) m.rod(p.cream, [-0.698, 0.512, 0.451], [-0.691 + s * 0.193, 0.903, 0.434], 0.019);
  m.part(0);
  return m;
}

export function pincers(m: Model, big: boolean, gold = false) {
  const c = gold ? p.brick : p.vermilion,
    h = big ? 1.62 : 1.346;
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = 0.818 - i * 0.122,
        z = 0.4 - i * 0.385;
      m.part(z > 0.1 ? 12 : 11);
      path(m, c, 0.073, [
        [s * 0.47, 0.547, z * 0.69],
        [s * x, 0.36, z],
        [s * (x + 0.136), 0.089, z + 0.086],
      ]);
      m.ell(p.brick, s * x, 0.366, z, 0.113, 0.094, 0.091);
      m.part(0);
    }
    m.part(13);
    m.rod(c, [0.47 * s, 0.813, 0.025], [0.89 * s, h - 0.26, 0.132], 0.125, 0.096);
    m.ell(c, s * 0.883, h - 0.119, 0.133, 0.226, 0.222, 0.176);
    for (const i of sides)
      shape(
        m,
        i === s ? p.red : c,
        [
          [s * 0.878 + i * 0.091, h - 0.104, 0.128, 0.122],
          [s * 0.88 + i * 0.163, h + 0.071, 0.134, 0.104],
          [s * 0.88 + i * 0.11, h + 0.257, 0.161, 0.011],
        ],
        true,
        10,
      );
    if (big) m.ell(p.orange, s * 0.996, h + 0.009, 0.302, 0.032, 0.082, 0.019);
    m.part(0);
  }
}
function crab(armour: boolean) {
  const m = model();
  m.ell(p.beige, 0, 0.452, 0, 0.584, 0.217, 0.48);
  const skin = body(m, p.red, [0, 0.72, 0], [0.744, armour ? 0.479 : 0.366, 0.592], 0.631);
  for (const s of sides) {
    m.rod(p.brick, [s * 0.271, 0.944, 0.137], [s * 0.368, 1.292, 0.162], 0.077);
    eye(m, s * 0.368, 1.313, 0.165, 1.27);
    m.ell(p.blush, s * 0.401, 0.686, skin(0.4, 0.686), 0.064, 0.031, 0.021);
  }
  path(m, p.night, 0.027, [
    [-0.128, 0.729, 0.591],
    [0, 0.65, 0.61],
    [0.128, 0.729, 0.591],
  ]);
  if (armour) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.165;
      m.ell(p.orange, x, 0.949, skin(x, 0.949), 0.044, 0.036, 0.022);
      m.ell(p.brick, x, 0.959, -0.352, 0.1, 0.327, 0.185, -0.41);
    }
    m.rod(p.gold, [0, 1.018, 0], [0, 1.22, 0], 0.482, 0.246, 16);
  }
  pincers(m, armour);
  return m;
}

function washi(ink: boolean) {
  const m = model();
  const skin = body(m, p.paper, [0, 0.764, 0], [0.527, 0.613, 0.497], 0.804);
  face(m, skin, 0.92, 0.182, 0.878, ink ? 'stern' : 'smile');
  m.rod(p.gold, [0, 0.79, 0.435], [0, 0.719, 0.718], 0.11, 0.008, 5);
  for (const s of sides) {
    m.part(11);
    m.ell(p.orange, s * 0.183, 0.128, 0.085, 0.113, 0.089, 0.19);
    m.part(5);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.54 + 0.1 * i),
        y = 0.692 + i * 0.125;
      m.ell(i === 0 ? p.mint : p.white, x, y, -0.065, 0.126, 0.429, 0.139, 0, 0, -s * 0.545);
      m.ell(ink ? p.ink : p.aqua, x + 0.188 * s, y + 0.323, -0.065, 0.097, 0.193, 0.099, 0, 0, -s * 0.545);
    }
    m.part(15);
    m.ell(p.paper, s * 0.24, 0.593, -0.441, 0.208, 0.179, 0.52, 0.232, s * 0.37);
    m.part(0);
  }
  for (let i = -1; i <= 1; i++)
    m.ell(i === 0 ? p.ink : p.cloud, i * 0.138, 1.303, -0.086, 0.069, 0.241, 0.13, -0.388, 0, i * 0.23);
  body(m, p.red, [0, 0.472, 0.442], [0.118, 0.111, 0.024], 0.28);
  m.ell(p.paper, 0, 0.47, 0.469, 0.049, 0.05, 0.012);
  if (ink) for (let i = -2; i <= 2; i++) m.ell(p.gray, i * 0.145, 0.346, 0.366, 0.025, 0.022, 0.019);
  return m;
}
function rakkyo(grown: boolean) {
  const m = model();
  for (const s of sides) {
    const x = s * 0.447;
    twinHead(m, p.paper, x, 0.846, 0.415, 0.444, 0.384, grown);
    shape(m, p.white, [
      [x, 1.092, 0, 0.272],
      [x, 1.355, 0, 0.133],
      [x + s * 0.061, 1.504, 0, 0.021],
    ]);
    for (let i = -1; i <= 1; i++) {
      m.ell(p.violet, x + 0.086 * i, 1.456 + i * 0.038, 0, 0.095, 0.153, 0.124, 0, 0, -i * 0.446);
      m.part(11);
      shape(
        m,
        p.tan,
        [
          [x + i * 0.259, 0.02, 0.068, 0.021],
          [x + i * 0.205, 0.25, -0.06, 0.054],
          [x, 0.485, 0, 0.097],
        ],
        true,
        9,
      );
      m.part(0);
    }
    if (grown) {
      m.rod(p.gold, [x, 1.235, 0], [x, 1.377, 0], 0.287, 0.257, 19);
      m.ell(p.red, x, 1.306, 0.277, 0.076, 0.069, 0.023);
      for (let i = 0; i < 2; i++)
        m.ell(p.gold, x + s * 0.28, 1.296 - i * 0.127, -0.135, 0.195, 0.062, 0.091, 0, 0, -s * 0.36);
    }
  }
  return m;
}
function sandSpirit(gust: boolean) {
  const m = model();
  const c = gust ? p.sand : p.skinMid;
  shape(m, p.beige, [
    [0, 0, 0, 0.01],
    [0, 0.021, 0, 1.08, 0.665],
    [0, 0.104, 0, 0.986, 0.57],
    [0, 0.45, 0, 0.475, 0.388],
  ]);
  for (let j = 0; j < 3; j++)
    m.rod(
      j === 1 ? p.sand : p.tan,
      [0, j * 0.096 + 0.109, 0],
      [0, j * 0.096 + 0.131, 0],
      0.892 - j * 0.133,
      0.868 - j * 0.133,
      28,
    );
  shape(m, c, [
    [0, 0.32, 0, 0.351],
    [0, 0.505, 0, 0.378],
    [0, 0.939, 0, 0.616, 0.41],
    [0, 1.179, 0, 0.483, 0.326],
    [0, 1.272, 0, 0.225],
  ]);
  for (const s of sides) {
    m.ell(c, 0.264 * s, 1.039, 0.248, 0.327, 0.208, 0.21);
    m.part(13);
    m.ell(c, 0.639 * s, 1.043, 0, 0.369, 0.252, 0.226, 0, 0, -0.28 * s);
    m.rod(c, [0.898 * s, 0.942, 0], [0.942 * s, 1.405, 0.103], 0.147, 0.198);
    m.ell(c, 0.948 * s, 1.461, 0.105, 0.228, 0.219, 0.22);
    for (let i = -1; i <= 1; i++) m.ell(p.sand, 0.949 * s + 0.082 * i, 1.514, 0.29, 0.051, 0.091, 0.053);
    m.part(0);
    if (gust) {
      const points = Array.from({ length: 20 }, (_, i): [number, number, number] => [
        0.94 * s + (0.23 - 0.009 * i) * sin(i * 0.536),
        1.876 + (0.23 - 0.009 * i) * cos(i * 0.536),
        0,
      ]);
      m.part(13);
      path(m, p.white, 0.028, points);
      m.part(0);
      m.ell(p.mint, 0.63 * s, 0.521, 0.145, 0.179, 0.052, 0.141, 0, 0, s * 0.349);
    }
  }
  const skin = body(m, c, [0, 1.483, 0], [0.358, 0.362, 0.33], 0.759);
  face(m, skin, 1.512, 0.128, 0.72, gust ? 'stern' : 'smile');
  crown(m, 1.829, 0.228);
  m.rod(p.orange, [0, 0.429, 0], [0, 0.528, 0], 0.436, 0.459);
  m.ell(p.red, 0, 0.48, 0.453, 0.083, 0.078, 0.023);
  return m;
}
export const tottori: Builders = {
  'tottori-nijisseikishi': pearKnight,
  'tottori-beniganin': () => crab(false),
  'tottori-beniyoroigani': () => crab(true),
  'tottori-perawashi': () => washi(false),
  'tottori-sumiewashi': () => washi(true),
  'tottori-rakkyon': () => rakkyo(false),
  'tottori-rakkyo-musha': () => rakkyo(true),
  'tottori-boss-sakyu-majin': () => sandSpirit(false),
  'tottori-boss-sakyu-majin.p0': () => sandSpirit(true),
};
