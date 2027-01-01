import { p, sides, sin, cos, tau, sculpt, blossom, sprout } from '../centralParts/parts';
import { shape } from '../heroShape';
import { dragonHead, steam } from './parts';

function peanut(knight: boolean) {
  const { m, ell, rod, head, feet, band } = sculpt();
  feet(p.brown, 0.219);
  ell(p.sand, 0, 0.583, 0, 0.421, 0.463, 0.371);
  head(p.sand, 0, 1.22, 0, 0.477, 0.484, 0.416, knight, 0.021, 0.877);
  for (const s of sides) {
    m.part(13);
    ell(p.tan, s * 0.448, 0.691, 0.062, 0.125, 0.239, 0.121, 0, 0, s * 0.54);
    m.part(0);
    for (let j = -2; j <= 2; j++) {
      const x = 0.118 * j,
        z = 0.368 * Math.sqrt(1 - (x / 0.421) ** 2);
      for (const t of sides) rod(p.tan, [x, 0.447, s * z], [x + 0.075 * t, 0.587, s * z], 0.014);
    }
  }
  if (knight) {
    ell(p.brown, 0, 1.477, 0, 0.537, 0.266, 0.466);
    band(p.tan, 1.441, 0.547, 0.061);
    ell(p.gold, 0, 1.803, 0, 0.131, 0.314, 0.105, -0.706);
    m.part(14);
    ell(p.brown, 0.586, 0.719, 0.391, 0.385, 0.482, 0.129);
    for (const s of sides) ell(p.sand, 0.586, 0.72 + 0.16 * s, 0.451, 0.308, 0.273, 0.102);
    for (let j = -2; j <= 2; j++)
      rod(p.tan, [0.429, 0.633 + j * 0.093, 0.534], [0.729, 0.776 + j * 0.093, 0.534], 0.017);
    m.part(0);
  }
  blossom(m, -0.147, 1.631, 0.217, 0.19, p.yellow);
  return m;
}

function pear(princess: boolean) {
  const { m, ell, rod, head, feet } = sculpt();
  feet(p.tan, 0.226);
  const skin = head(p.sand, 0, 0.878, 0, 0.729, 0.679, 0.687, princess, 0.034, 0.988);
  for (let j = 0; j < 41; j++) {
    const x = 0.648 * sin(2.39996 * j),
      y = 0.89 + 0.529 * cos(j * 1.253);
    if (skin(x, y) < 0.18) continue;
    for (const s of sides)
      if (s < 0 || Math.abs(x) > 0.431 || Math.abs(y - 0.909) > 0.221)
        ell(p.brown, x, y, s * skin(x, y), 0.023, 0.026, 0.021);
  }
  rod(p.brown, [0, 1.492, 0], [0.084, 1.738, 0], 0.056, 0.043);
  sprout(m, 0.014, 1.557, 0, -1.106);
  m.part(13);
  for (const s of sides) ell(p.tan, s * 0.711, 0.728, 0, 0.108, 0.213, 0.106, 0, 0, -s * 0.755);
  m.part(0);
  if (princess) {
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      ell(j % 2 ? p.green : p.leaf, 0.547 * sin(a), 0.416, 0.519 * cos(a), 0.267, 0.307, 0.098, -0.81, a);
    }
    blossom(m, 0.311, 1.436, 0.279, 0.214);
    blossom(m, 0.482, 1.311, 0.217, 0.142);
    m.part(14);
    rod(p.brown, [0.777, 0.244, 0.154], [0.916, 1.319, 0.113], 0.03);
    blossom(m, 0.917, 1.384, 0.114, 0.232);
    m.part(0);
  } else
    for (let j = 0; j < 3; j++)
      ell(p.paper, 0.436 + 0.076 * j, 1.282 - 0.093 * j, 0.238, 0.136, 0.138, 0.125);
  return m;
}

function clam(surfer: boolean) {
  const { m, head, ell, rod, surf } = sculpt();
  surf(0.994);
  if (surfer) {
    ell(p.yellow, 0, 0.317, 0, 1.094, 0.086, 0.462, 0, 0, 0.121);
    shape(
      m,
      p.azure,
      [
        [-0.438, 0.149, -0.212, 0.494],
        [-0.591, 0.72, -0.32, 0.382],
        [-0.659, 1.467, -0.257, 0.292],
        [-0.318, 1.743, -0.217, 0.186],
        [0.182, 1.543, -0.193, 0.055],
      ],
      true,
    );
    for (let j = 0; j < 6; j++)
      ell(p.ice, 0.104 - j * 0.1, 1.568 + 0.129 * sin(j * 0.64), -0.041, 0.121, 0.131, 0.137);
  } else
    for (let i = -1; i <= 1; i++)
      rod(p.sky, [0, 1.317, 0], [0.253 * i, 1.84 - 0.136 * i * i, 0], 0.039, 0.071);
  const y = surfer ? 0.88 : 0.778;
  head(p.beige, 0, y, 0.072, 0.704, 0.531, 0.427, surfer, -0.027, 0.933, 0.814);
  ell(p.tan, 0, y - 0.362, 0.071, 0.716, 0.125, 0.453);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.318;
    ell(j % 2 ? p.sand : p.brown, 0.49 * sin(a), y + 0.402 * cos(a), -0.11, 0.14, 0.348, 0.191, 0, 0, -a);
  }
  m.part(5);
  for (const s of sides)
    ell(
      p.sky,
      s * 0.726,
      y - 0.104,
      0.034,
      surfer ? 0.412 : 0.17,
      0.099,
      0.148,
      0,
      0,
      surfer ? 0.36 : -0.239 * s,
    );
  m.part(0);
  return m;
}

function lighthouse() {
  const { m, rod, ell, head, band, loop, crown, surf } = sculpt();
  surf(0.914);
  ell(p.paper, 0, 0.696, -0.106, 0.499, 0.541, 0.504);
  m.part(15);
  loop(p.paper, 0.418, 0.778, -0.388, 0.248, 0.245, 0.112, true);
  m.part(0);
  head(p.white, 0, 1.238, 0.136, 0.548, 0.473, 0.486, true, 0.041, 0.979);
  ell(p.paper, 0, 1.083, 0.581, 0.267, 0.146, 0.152);
  ell(p.night, 0, 1.147, 0.694, 0.106, 0.074, 0.075);
  for (const s of sides) {
    m.part(12);
    ell(p.white, 0.274 * s, 0.401, 0.304, 0.164, 0.238, 0.165);
    m.part(0);
    ell(p.cloud, s * 0.526, 1.287, 0.032, 0.147, 0.316, 0.151, 0, 0, 0.342 * s);
    rod(p.cream, [s * 0.231, 1.874, 0], [s * 1.146, 1.869, 0], 0.047, 0.143);
  }
  band(p.red, 0.859, 0.506, 0.11);
  ell(p.gold, 0, 0.772, 0.458, 0.094, 0.113, 0.036);
  band(p.navy, 1.684, 0.418, 0.081);
  band(p.cream, 1.869, 0.284, 0.351);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    rod(p.ochre, [0.284 * sin(a), 1.667, 0.284 * cos(a)], [0.284 * sin(a), 2.024, 0.284 * cos(a)], 0.027);
  }
  band(p.red, 2.074, 0.419, 0.137, 0.261);
  crown(2.174, 0.778);
  return m;
}

function soyDragon(boiling: boolean) {
  const { m, head, rod, ell, band, crown, loop } = sculpt();
  const skin = boiling ? p.brick : p.brown;
  band(p.tan, 0.342, 0.627, 0.661, 0.706);
  for (let i = 0; i < 16; i++) {
    const x = sin((i * tau) / 16),
      z = cos((i * tau) / 16);
    rod(p.brown, [0.627 * x, 0.033, 0.627 * z], [0.706 * x, 0.673, 0.706 * z], 0.019);
    if (i % 3 === 0) ell(p.bark, 0.709 * x, 0.583, 0.709 * z, 0.052, 0.16, 0.05);
  }
  for (const y of [0.16, 0.518]) band(p.bark, y, 0.654 + y * 0.12, 0.061);
  band(p.bark, 0.68, 0.696, 0.038);
  ell(skin, 0, 1.089, -0.12, 0.473, 0.624, 0.431);
  head(skin, 0, 1.614, 0.109, 0.624, 0.511, 0.559, true, 0.093, 1.14);
  dragonHead(m, skin, boiling ? p.apricot : p.azure, 1.614);
  for (const s of sides) {
    m.part(13);
    rod(skin, [s * 0.313, 1.047, 0], [s * 0.731, 0.852, 0.349], 0.175, 0.131);
    m.part(14);
    ell(p.sand, s * 0.764, 0.96, 0.472, 0.166, 0.194, 0.172);
    for (let j = -1; j <= 1; j++) ell(p.cream, s * 0.762 + 0.096 * j, 0.842, 0.597, 0.034, 0.092, 0.038);
    m.part(0);
    if (boiling) {
      steam(m, s * 0.787, 1.029, -0.233, 0.148);
      loop(p.orange, s * 0.842, 0.42, 0.135, 0.301, 0.19, 0.034);
      ell(p.white, s * 0.247, 1.686, 0.626, 0.067, 0.089, 0.044);
    }
  }
  crown(2.144, 1.034);
  return m;
}

export const chiba = {
  'chiba-horipii': () => peanut(false),
  'chiba-peanight': () => peanut(true),
  'chiba-sharirin': () => pear(false),
  'chiba-kousui-hime': () => pear(true),
  'chiba-kujukurin': () => clam(false),
  'chiba-naminori-gai': () => clam(true),
  'chiba-midboss-inubouken': lighthouse,
  'chiba-boss-shoyu-ryu': () => soyDragon(false),
  'chiba-boss-shoyu-ryu.p0': () => soyDragon(true),
};
