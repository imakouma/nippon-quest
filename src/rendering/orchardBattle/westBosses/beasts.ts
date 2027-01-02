import { NQ as p } from '../../palette';
import { body, boots, face, sides } from '../aomoriParts';
import { model, type Model } from '../geometry';
import { shape } from '../heroShape';
import { crown, gem, loop, sash, tile } from './parts';

function horns(m: Model, ivory: string, height: number, length: number) {
  for (const s of sides)
    shape(
      m,
      ivory,
      [
        [s * 0.353, height, -0.016, 0.119],
        [s * 0.518, height + 0.061, -0.021, 0.099],
        [s * length, height + 0.248, 0.021, 0.064],
        [s * (length + 0.042), height + 0.376, 0.074, 0.003],
      ],
      true,
      12,
    );
}
function cattle(jersey: boolean) {
  const m = model(),
    fur = jersey ? p.tan : p.night;
  m.ell(fur, 0, 0.647, -0.284, 0.631, 0.55, 0.79, 0, 0, 0, 22);
  for (const s of sides)
    for (const d of sides) {
      const x = 0.361 * s,
        z = -0.283 + 0.452 * d;
      m.part(d > 0 ? 12 : 11);
      m.rod(fur, [x, 0.674, z], [x, 0.106, z], 0.175, 0.111);
      tile(m, p.bark, x, 0.091, z + 0.027, 0.141, 0.089, 0.168, 0.45);
      m.part(0);
      if (jersey) m.ell(p.cream, s * 0.523, 0.706, z - 0.016, 0.081, 0.172, 0.104);
    }
  m.part(15);
  shape(
    m,
    fur,
    [
      [0, 0.875, -0.921, 0.041],
      [0.153, 0.592, -1.129, 0.038],
      [0.346, 0.39, -1.123, 0.021],
    ],
    true,
  );
  m.ell(p.bark, 0.34, 0.372, -1.124, 0.081, 0.113, 0.084);
  m.part(0);
  const skin = body(m, fur, [0, 1.044, 0.292], [0.58, 0.531, 0.467], jersey ? 0.91 : 0.55);
  face(m, skin, 1.137, 0.221, 1, jersey ? 'smile' : 'stern');
  horns(m, p.beige, 1.298, jersey ? 0.586 : 0.786);
  for (const s of sides) {
    m.ell(fur, s * 0.544, 1.316, 0.215, 0.228, 0.119, 0.105, 0, 0, s * 0.17);
    m.ell(jersey ? p.blush : p.brick, s * 0.584, 1.309, 0.294, 0.129, 0.063, 0.047, 0, 0, s * 0.17);
  }
  body(m, jersey ? p.beige : p.slate, [0, 0.886, 0.702], [0.369, 0.188, 0.183], 0.72);
  for (const s of sides) m.ell(p.ink, s * 0.123, 0.912, 0.87, 0.051, 0.033, 0.02);
  if (jersey) {
    sash(m, p.red, 0.633, 0.603, 0.599);
    m.rod(p.gold, [0, 0.62, 0.62], [0, 0.44, 0.645], 0.082, 0.149);
    m.ell(p.ochre, 0, 0.419, 0.643, 0.053, 0.055, 0.054);
  } else loop(m, p.gold, 0, 0.779, 0.911, 0.118, 0.026);
  crown(m, 1.567, 0.207, 0.276);
  return m;
}
function cat() {
  const m = model();
  boots(m, p.ink, 0.309, 1.05);
  body(m, p.brick, [0, 0.646, 0], [0.534, 0.592, 0.496]);
  m.ell(p.vermilion, 0, 0.574, 0.409, 0.349, 0.35, 0.124);
  gem(m, 0, 0.652, 0.534, 0.073, p.gold);
  const mask = body(m, p.brick, [0, 1.297, 0], [0.546, 0.416, 0.477], 0.79);
  face(m, mask, 1.322, 0.203, 0.962, 'stern');
  for (const s of sides) {
    shape(m, p.brick, [
      [s * 0.339, 1.523, 0, 0.197, 0.142],
      [s * 0.484, 1.895, 0.022, 0.014, 0.013],
    ]);
    m.ell(p.blush, 0.397 * s, 1.676, 0.083, 0.061, 0.162, 0.034, 0, 0, -s * 0.459);
    for (let j = 0; j < 3; j++)
      m.rod(
        p.night,
        [s * 0.325, 1.159 + 0.05 * j, 0.36],
        [s * (0.661 + 0.024 * j), 1.112 + j * 0.103, 0.321],
        0.012,
        0.006,
        7,
      );
  }
  m.rod(p.red, [0, 0.931, 0], [0, 1.012, 0], 0.49);
  m.part(13);
  m.ell(p.brick, -0.506, 0.833, 0.141, 0.169, 0.34, 0.181, 0, 0, 0.24);
  m.ell(p.brick, -0.583, 1.081, 0.227, 0.159, 0.151, 0.185);
  m.ell(p.brick, 0.441, 0.586, 0.263, 0.153, 0.26, 0.173, 0, 0, -0.38);
  m.part(14);
  tile(m, p.gold, 0.413, 0.528, 0.468, 0.181, 0.26, 0.064, 0.54);
  tile(m, p.ochre, 0.414, 0.546, 0.535, 0.088, 0.024, 0.01);
  m.part(15);
  shape(
    m,
    p.brick,
    [
      [0, 0.301, -0.334, 0.088],
      [0.425, 0.357, -0.558, 0.089],
      [0.685, 0.567, -0.348, 0.083],
      [0.708, 0.901, -0.27, 0.071],
      [0.571, 1.055, -0.238, 0.054],
    ],
    true,
  );
  m.part(0);
  crown(m, 1.704, 0.209);
  return m;
}
function raccoon() {
  const m = model();
  m.part(15);
  for (let j = 0; j < 5; j++)
    m.ell(j % 2 ? p.bark : p.brown, 0.347 + 0.11 * j, 0.319 + 0.135 * j, -0.445, 0.237, 0.241, 0.261);
  m.part(0);
  boots(m, p.bark);
  m.ell(p.brown, 0, 0.711, 0, 0.624, 0.652, 0.526);
  m.ell(p.sand, 0, 0.617, 0.319, 0.489, 0.468, 0.265);
  m.ell(p.beige, 0, 0.571, 0.557, 0.21, 0.189, 0.043);
  const skin = body(m, p.brown, [0, 1.284, 0], [0.55, 0.424, 0.476]);
  face(m, skin, 1.293, 0.227, 0.88, 'stern');
  for (const s of sides) {
    m.ell(p.bark, s * 0.393, 1.534, 0, 0.153, 0.146, 0.12);
    m.part(13);
    m.ell(p.brown, s * 0.539, 0.778, 0.124, 0.129, 0.303, 0.162, 0, 0, s * 0.375);
    m.part(0);
    m.ell(p.bark, s * 0.246, 1.279, 0.371, 0.183, 0.129, 0.046, 0, s * 0.531, s * 0.31);
  }
  m.ell(p.beige, 0, 1.151, 0.436, 0.171, 0.113, 0.098);
  m.ell(p.ink, 0, 1.204, 0.53, 0.073, 0.046, 0.036);
  m.rod(p.tan, [0, 1.582, 0], [0, 1.841, 0], 0.731, 0.131, 24);
  m.rod(p.ochre, [0, 1.564, 0], [0, 1.59, 0], 0.728, 0.74, 24);
  crown(m, 1.805, 0.221);
  return m;
}
function mole() {
  const m = model();
  const hide = body(m, p.gray, [0, 0.829, 0], [0.662, 0.757, 0.634]);
  face(m, hide, 1.123, 0.197, 0.864, 'stern');
  m.ell(p.cloud, 0, 0.847, 0.602, 0.246, 0.147, 0.139);
  m.ell(p.night, 0, 0.902, 0.709, 0.129, 0.068, 0.057);
  for (const s of sides) {
    m.part(13);
    m.ell(p.slate, s * 0.533, 0.729, 0.059, 0.252, 0.379, 0.311, 0, 0, -s * 0.563);
    m.part(14);
    m.ell(p.silver, s * 0.636, 0.605, 0.307, 0.206, 0.163, 0.17);
    for (const x of [-1, 0, 1])
      m.rod(
        p.paper,
        [s * 0.635 + x * 0.097, 0.616, 0.382],
        [s * 0.669 + x * 0.122, 0.42, 0.552],
        0.056,
        0.006,
      );
    m.part(0);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.427 + 0.067 * i),
        z = -0.175 + i * 0.181;
      m.rod(i % 2 ? p.ice : p.silver, [x, 0.955, z], [x * 1.22, 1.244 + 0.071 * (i % 2), z], 0.118, 0.006, 5);
    }
  }
  boots(m, p.slate, 0.29, 0.94);
  crown(m, 1.526);
  return m;
}
function salamander() {
  const m = model();
  m.ell(p.brown, 0, 0.566, -0.341, 0.717, 0.463, 0.868, 0, 0, 0, 24);
  m.part(15);
  shape(
    m,
    p.brown,
    [
      [0, 0.612, -0.877, 0.27],
      [0.486, 0.427, -1.236, 0.203],
      [0.958, 0.415, -0.841, 0.124],
      [1.129, 0.43, -0.46, 0.003],
    ],
    true,
  );
  m.part(0);
  const snout = body(m, p.brown, [0, 0.926, 0.252], [0.779, 0.373, 0.662], 0.827);
  face(m, snout, 0.939, 0.326, 1.095, 'smile');
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const z = 0.217 - i * 0.863;
      m.part(i === 0 ? 12 : 11);
      m.ell(p.tan, s * 0.664, 0.359, z, 0.221, 0.145, 0.269, 0, 0, 0.332 * s);
      for (const a of [-1, 0, 1])
        m.ell(p.brown, s * (0.811 + 0.038 * a), 0.22, z + 0.124 * a, 0.189, 0.076, 0.079, 0, 0.249 * s * a);
      m.part(0);
    }
    for (let j = 0; j < 4; j++)
      m.ell(p.bark, s * (0.3 + j * 0.066), 1.047 - j * 0.044, -0.135 - 0.179 * j, 0.078, 0.05, 0.06);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.903 + 0.136 * j);
      m.rod(j % 2 ? p.sky : p.azure, [x, 0.18, -0.824], [x, 1.436 - 0.18 * j, -0.765], 0.088, 0.06, 8);
      m.ell(p.ice, x, 1.437 - 0.18 * j, -0.76, 0.063, 0.084, 0.063);
    }
  }
  crown(m, 1.272, 0.238, 0.265);
  return m;
}
function serpent() {
  const m = model();
  tile(m, p.tan, 0, 0.169, 0, 0.789, 0.092, 0.446);
  for (const s of sides) tile(m, p.slate, 0.606 * s, 0.098, 0, 0.129, 0.097, 0.421);
  for (let i = 0; i < 3; i++) {
    const w = 0.617 - 0.071 * i;
    loop(m, p.paper, 0, 0.413 + i * 0.225, 0, w, 0.131, 'y', w * 0.728);
    for (const s of sides) m.ell(p.gold, s * 0.25, 0.43 + i * 0.222, w * 0.667 + 0.11, 0.021, 0.022, 0.016);
  }
  shape(
    m,
    p.paper,
    [
      [-0.289, 0.712, -0.101, 0.163],
      [-0.354, 0.973, -0.122, 0.171],
      [-0.088, 1.214, 0.023, 0.201],
      [0, 1.388, 0.091, 0.203],
    ],
    true,
  );
  const head = body(m, p.paper, [0, 1.381, 0.165], [0.386, 0.374, 0.352]);
  face(m, head, 1.398, 0.153, 0.806, 'smile');
  for (const s of sides) m.rod(p.red, [0, 1.226, 0.488], [s * 0.033, 1.131, 0.56], 0.018, 0.005);
  crown(m, 1.716, 0.182, 0.135);
  return m;
}
export function beasts(id: string) {
  switch (id) {
    case 'aichi-midboss-tokoname-neko':
      return cat();
    case 'mie-midboss-oosansho-ou':
      return salamander();
    case 'shiga-midboss-ponpoko-oyabun':
      return raccoon();
    case 'hyogo-midboss-tajima-mogyu':
      return cattle(false);
    case 'shimane-midboss-shirogane-mogura':
      return mole();
    case 'okayama-midboss-mouretsu-jersey':
      return cattle(true);
    case 'yamaguchi-midboss-kintai-shirohebi':
      return serpent();
  }
}
