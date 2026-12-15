import { NQ as p } from '../../palette';
import { boots, face, sides } from '../aomoriParts';
import { model, type Model } from '../geometry';
import { turnFrom } from '../heroShape';
import { crown, tile, loop, lathe, tassel } from './parts';

function roof(m: Model, y: number, r: number, h: number, col: string, edge: string, square = true) {
  const start = m.vertices.length;
  lathe(
    m,
    col,
    [
      [y - 0.033, 0.001],
      [y - 0.033, r * 1.43],
      [y + h, r * 0.15],
      [y + h, 0.001],
    ],
    0.81,
    0,
    0,
    square ? 4 : 12,
  );
  if (square) turnFrom(m, start, Math.PI * 0.25);
  for (const s of sides) {
    tile(m, edge, 0, y, s * r * 0.89, r * 0.933, 0.039, 0.058);
    tile(m, edge, s * r * 0.908, y, 0, 0.056, 0.039, r * 0.87);
    for (const d of sides)
      m.rod(edge, [s * 0.056, y + h, d * 0.035], [s * r * 0.92, y + 0.023, d * r * 0.872], 0.036, 0.042);
  }
}
function keep() {
  const m = model();
  const base = tile(m, p.slate, 0, 0.394, 0, 0.748, 0.325, 0.638, 0.43);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.258 + 0.051 * (j % 2);
      tile(
        m,
        j % 2 ? p.gray : p.silver,
        x,
        0.247 + 0.136 * j,
        base(x, 0.247 + 0.136 * j),
        0.117,
        0.059,
        0.028,
      );
    }
  const wall = tile(m, p.paper, 0, 0.968, 0, 0.561, 0.286, 0.509);
  face(m, wall, 1.003, 0.222, 0.986, 'stern');
  for (const s of sides)
    for (const d of sides) {
      tile(m, p.gray, s * 0.511, 0.177, d * 0.407, 0.161, 0.168, 0.203);
      tile(m, p.slate, s * 0.534, 1.011, d * 0.48, 0.034, 0.223, 0.043);
    }
  roof(m, 0.687, 0.825, 0.162, p.gray, p.slate);
  roof(m, 1.211, 0.693, 0.211, p.slate, p.gray);
  tile(m, p.cloud, 0, 1.429, 0, 0.427, 0.173, 0.358);
  for (let i = -1; i <= 1; i++) tile(m, p.night, i * 0.242, 1.461, 0.359, 0.049, 0.056, 0.016);
  roof(m, 1.586, 0.538, 0.16, p.gray, p.ochre);
  crown(m, 1.74, 0.207);
  return m;
}
function storehouse() {
  const m = model();
  const plaster = tile(m, p.cloud, 0, 0.87, 0, 0.666, 0.5, 0.54);
  face(m, plaster, 1.051, 0.253, 0.989, 'stern');
  for (const s of sides) {
    tile(m, p.slate, s * 0.428, 0.487, 0, 0.217, 0.433, 0.55);
    tile(m, p.gray, s * 0.449, 0.14, 0, 0.269, 0.139, 0.56);
    for (let j = 0; j < 3; j++) tile(m, p.silver, s * (0.294 + j * 0.124), 0.571, 0.557, 0.017, 0.325, 0.017);
    tile(m, p.gray, s * 0.693, 0.745, 0.02, 0.129, 0.321, 0.325);
    tile(m, p.paper, s * 0.677, 0.745, 0.329, 0.12, 0.035, 0.032);
  }
  tile(m, p.ink, 0, 0.619, 0.55, 0.189, 0.228, 0.075);
  tile(m, p.gold, 0, 0.638, 0.629, 0.084, 0.034, 0.01);
  roof(m, 1.378, 0.835, 0.364, p.brick, p.slate);
  for (let j = -4; j <= 4; j++)
    m.rod(p.red, [j * 0.154, 1.382, 0.772], [j * 0.135, 1.739, 0.021], 0.05, 0.046);
  crown(m, 1.718);
  return m;
}
function village(festival: boolean) {
  const m = model(),
    wood = festival ? p.brown : p.tan;
  const sign = tile(m, festival ? p.tan : p.beige, 0, 0.759, 0, 0.573, 0.44, 0.474);
  face(m, sign, 0.822, 0.236, 1.078, festival ? 'stern' : 'smile');
  for (const s of sides) {
    for (const d of sides) {
      tile(m, wood, s * 0.511, 0.802, d * 0.448, 0.067, 0.398, 0.064);
      if (festival) {
        m.rod(p.bark, [s * 0.427, 0.255, d * 0.314], [s * 0.673, 0.255, d * 0.314], 0.219, 0.222, 16);
        loop(m, p.tan, s * 0.679, 0.255, d * 0.314, 0.153, 0.035, 'x');
        m.ell(p.gold, s * 0.703, 0.255, d * 0.314, 0.051, 0.068, 0.068);
      } else tile(m, p.slate, s * 0.322, 0.161, d * 0.259, 0.189, 0.153, 0.196);
    }
    if (festival) {
      for (let i = 0; i < 4; i++)
        m.ell(
          i % 2 ? p.red : p.paper,
          s * (0.674 + 0.112 * Math.sin(i * 0.707)),
          0.935 - 0.106 * i,
          0.133,
          0.078,
          0.077,
          0.074,
        );
      tassel(m, s * 0.767, 0.593, 0.145);
    } else {
      tile(m, p.brown, s * 0.649, 0.709, 0, 0.159, 0.259, 0.313);
      tile(m, p.forest, 0.117 * s, 1.147, 0.494, 0.114, 0.098, 0.036);
    }
  }
  tile(m, wood, 0, 0.393, 0, 0.641, 0.09, 0.511);
  if (festival) {
    for (const y of [0.36, 1.138]) tile(m, p.gold, 0, y, 0, 0.655, 0.046, 0.522);
    tile(m, p.bark, 0, 1.326, 0, 0.671, 0.179, 0.569);
    tile(m, wood, 0, 1.383, 0, 0.641, 0.059, 0.588);
    roof(m, 1.513, 0.786, 0.165, p.brown, p.bark);
    crown(m, 1.661);
  } else {
    roof(m, 1.237, 0.782, 0.593, p.tan, p.brown);
    for (let i = -5; i <= 5; i++) {
      m.rod(i % 2 ? p.sand : p.tan, [i * 0.124, 1.253, 0.702], [i * 0.027, 1.808, 0.125], 0.042, 0.022);
    }
    crown(m, 1.794);
  }
  return m;
}
function lantern(stone: boolean) {
  const m = model();
  const lamp = tile(m, stone ? p.cream : p.gold, 0, 0.979, 0, 0.557, 0.469, 0.49, 0.475);
  face(m, lamp, 0.966, 0.251, 1.022, stone ? 'smile' : 'stern');
  for (const s of sides) {
    for (const d of sides) {
      tile(m, stone ? p.ochre : p.brick, s * 0.483, 0.994, d * 0.462, 0.035, 0.492, 0.031);
      tile(m, p.brown, s * 0.446, 0.255, d * 0.276, 0.052, 0.253, 0.058);
    }
    if (!stone) {
      m.rod(p.brick, [s * 0.536, 1.373, 0], [s * 0.785, 1.552, 0], 0.057, 0.047);
      tassel(m, s * 0.757, 1.55, 0.012);
    }
  }
  if (stone) {
    boots(m, p.ochre, 0.341);
    m.rod(p.paper, [0, 0.227, 0], [0, 0.555, 0], 0.659, 0.512, 14);
    for (const s of sides) m.ell(p.cream, s * 0.619, 0.693, 0, 0.116, 0.233, 0.161, 0, 0, -s * 0.586);
    lathe(m, p.gold, [
      [1.38, 0.001],
      [1.38, 0.749],
      [1.461, 0.689],
      [1.558, 0.21],
      [1.57, 0.001],
    ]);
  } else {
    tile(m, p.tan, 0, 0.307, 0, 0.322, 0.233, 0.259);
    tile(m, p.bark, 0, 0.481, 0, 0.754, 0.054, 0.577);
    tile(m, p.red, 0, 1.472, 0, 0.667, 0.071, 0.559);
    for (const y of [0.624, 1.306])
      for (let i = -5; i <= 5; i++) tile(m, p.brick, 0.077 * i, y, 0.487, 0.014, 0.059, 0.013);
  }
  for (const y of [0.539, 1.397]) tile(m, p.ochre, 0, y, 0, 0.601, 0.043, 0.513);
  crown(m, 1.548);
  return m;
}
function bridge() {
  const m = model();
  // A stone arch over the river, with blue reflections running between the piers.
  for (const s of sides) tile(m, p.slate, 0.53 * s, 0.39, 0, 0.182, 0.343, 0.438);
  for (let i = 0; i < 11; i++) {
    const a = ((i - 5) * Math.PI) / 11;
    m.rod(
      p.gray,
      [0.414 * Math.sin(a), 0.144 + 0.419 * Math.cos(a), -0.406],
      [0.414 * Math.sin(a), 0.144 + 0.419 * Math.cos(a), 0.417],
      0.124,
      0.124,
      6,
    );
  }
  const skin = tile(m, p.slate, 0, 0.927, 0, 0.714, 0.418, 0.452, 0.477);
  face(m, skin, 1.016, 0.294, 1.144, 'calm');
  for (const s of sides) {
    loop(m, p.ochre, 0.297 * s, 1.019, 0.493, 0.211, 0.031);
    m.ell(p.sky, s * 0.32, 1.113, 0.516, 0.031, 0.079, 0.014, 0, 0, -0.48);
    m.rod(p.ochre, [0.502 * s, 1.028, 0.489], [0.709 * s, 1.044, 0.128], 0.024);
  }
  m.rod(p.gold, [-0.082, 1.061, 0.502], [0.082, 1.061, 0.502], 0.022);
  tile(m, p.azure, 0, 0.049, 0, 0.783, 0.044, 0.596, 0.504);
  tile(m, p.ice, 0, 0.072, 0.538, 0.65, 0.023, 0.041);
  crown(m, 1.331);
  return m;
}
function gorge() {
  const m = model();
  for (const s of sides) {
    for (const d of sides) {
      const x = s * (d === 1 ? 0.635 : 0.814),
        y = d === 1 ? 0.912 : 1.125;
      lathe(
        m,
        d === 1 ? p.tan : p.brown,
        [
          [0.082, 0.245],
          [y * 0.414, 0.256],
          [y, 0.18],
          [y + 0.324, 0.193],
          [y + 0.35, 0.009],
        ],
        0.98,
        x,
        d * 0.238,
        7,
      );
      m.ell(p.forest, x, y + 0.328, d * 0.234, 0.201, 0.086, 0.193);
      for (let i = 0; i < 3; i++)
        m.rod(
          p.bark,
          [x - 0.162, 0.496 + 0.16 * i, d * 0.242],
          [x + 0.153, 0.502 + 0.162 * i, d * 0.242],
          0.017,
        );
    }
    tile(m, p.brown, s * 0.463, 0.306, 0, 0.186, 0.156, 0.339);
  }
  const cliff = tile(m, p.tan, 0, 0.931, 0, 0.548, 0.538, 0.369, 0.671);
  face(m, cliff, 1.158, 0.201, 0.912, 'stern');
  tile(m, p.brown, 0, 0.638, 0.368, 0.42, 0.187, 0.049, 0.61);
  for (let j = -3; j <= 3; j++) m.rod(p.sand, [0.105 * j, 0.444, 0.415], [0.105 * j, 0.833, 0.423], 0.027);
  m.ell(p.forest, 0, 1.411, 0, 0.454, 0.101, 0.363);
  crown(m, 1.483);
  return m;
}
export function landmarks(id: string) {
  switch (id) {
    case 'ishikawa-midboss-kiriko-taisho':
      return lantern(false);
    case 'fukui-midboss-kasumi-maru':
      return keep();
    case 'kyoto-midboss-kayabuki-monban':
      return village(false);
    case 'osaka-midboss-abare-danjiri':
      return village(true);
    case 'tottori-midboss-dosshiri-dozo':
      return storehouse();
    case 'nagasaki-midboss-megane-golem':
      return bridge();
    case 'kumamoto-midboss-kindouro':
      return lantern(true);
    case 'oita-midboss-yabakeiwa':
      return gorge();
  }
}
