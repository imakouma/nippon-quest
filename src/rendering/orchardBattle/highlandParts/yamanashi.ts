import { sculpt, p, sides, cos, sin, tau, sprout, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';
import { chopsticks, crystal } from './parts';

function grapes(ripe: boolean) {
  const { m, head, ell, rod, feet } = sculpt();
  feet(p.indigo, 0.266);
  head(p.violet, 0, 0.857, 0, ripe ? 0.657 : 0.55, 0.581, 0.537, ripe, 0, 0.902);
  const rows = ripe ? 4 : 3;
  for (let i = 0; i < rows; i++) {
    const count = 6 + 2 * i;
    for (let j = 0; j < count; j++) {
      const angle = ((j + i * 0.5) * tau) / count;
      const r = 0.258 + 0.117 * i,
        y = 0.346 + i * (ripe ? 0.318 : 0.411);
      if (cos(angle) > 0.648 && i > 0 && i < rows - 1) continue;
      const x = r * sin(angle),
        z = r * cos(angle);
      ell((j + i) % 3 ? p.violet : p.indigo, x, y, z, 0.227, 0.232, 0.217);
      ell(p.lavender, x - 0.053, y + 0.128, z + 0.154, 0.067, 0.046, 0.052);
    }
  }
  const top = ripe ? 1.461 : 1.347;
  rod(p.brown, [0, 1.191, 0], [0, top + 0.35, 0], 0.066, 0.052);
  for (const s of sides) {
    sprout(m, 0, top, 0, s);
    if (ripe || s > 0)
      shape(
        m,
        p.green,
        Array.from({ length: 20 }, (_, j) => {
          const a = j * 0.361;
          return [
            s * (0.412 - 0.282 * cos(a) * (1 - j / 26)),
            top + 0.172 + 0.212 * sin(a) * (1 - j / 24),
            -0.01 * j,
            0.036 - j * 0.001,
          ];
        }),
        true,
        8,
      );
    if (ripe) ell(p.green, s * 0.398, 0.989, -0.472, 0.343, 0.629, 0.144, 0.318, s * -0.21, 0.262 * s);
  }
  return m;
}
function pumpkin(hot: boolean) {
  const { m, head, ell, band, flame, feet, loop } = sculpt();
  feet(p.green, 0.354);
  head(p.green, 0, 0.664, 0, 0.644, 0.554, 0.59, hot, -0.033, 0.937);
  for (let j = 1; j <= 9; j++) {
    const a = (j * tau) / 10;
    if (cos(a) > 0.72) continue;
    ell(j % 2 ? p.forest : p.green, 0.496 * sin(a), 0.652, 0.481 * cos(a), 0.256, 0.49, 0.271);
  }
  band(p.apricot, 1.031, 0.619, 0.105, 0.677);
  const height = hot ? 6 : 4;
  for (let j = 0; j < height; j++) {
    const r = 0.621 - j * 0.083;
    loop(j % 2 ? p.cream : p.beige, 0, 1.086 + j * 0.073, 0, r, r, 0.065);
    ell(p.orange, 0, 1.05 + j * 0.072, 0, r, 0.08, r);
  }
  for (const s of sides) {
    ell(p.green, s * 0.722, 0.673, 0.047, 0.216, hot ? 0.31 : 0.202, 0.211);
    for (let j = 0; j < (hot ? 5 : 2); j++) {
      const a = (0.657 + 0.262 * j) * s;
      const x = 0.703 * sin(a),
        z = 0.703 * cos(a);
      shape(
        m,
        j % 2 ? p.cream : p.beige,
        [
          [0.64 * x, 1.23, 0.64 * z, 0.063],
          [x, 1.093, z, 0.061],
          [x * 1.03, 0.938, z * 1.03, 0.064],
          [x, 0.763 - 0.083 * (j % 2), z, 0.043],
        ],
        true,
        9,
      );
    }
  }
  flame(0, 1.01 + 0.072 * height, 0, hot ? 0.222 : 0.171);
  if (hot) chopsticks(m, 0.577, 1.673, -0.056, p.beige);
  return m;
}
function inkstone(master: boolean) {
  const { m, head, ell, block, feet, rod } = sculpt();
  feet(p.night);
  const r = master ? 0.698 : 0.569;
  block(p.slate, 0, 0.882, 0, r, 0.755, 0.381, 0.355);
  block(p.night, 0, 1.287, 0.373, r - 0.114, 0.191, 0.079);
  block(p.gray, 0, 1.439, 0.455, r - 0.203, 0.015, 0.011);
  head(p.gray, 0, 0.674, 0.361, r - 0.07, 0.413, 0.092, master, 0.052, 0.932, 0.306);
  for (const s of sides) {
    m.part(13);
    ell(p.slate, s * (r + 0.049), 0.621, 0.101, 0.179, 0.163, 0.151);
    m.part(0);
    if (master) {
      ell(p.paper, s * 0.136, 0.508, 0.467, 0.188, 0.059, 0.054, 0, 0, -s * 0.23);
      ell(p.paper, -0.655, 1.143, -0.382, 0.097, 0.341, 0.047, 0, 0, 0.75 * s);
    }
  }
  if (master) {
    block(p.paper, 0, 1.098, 0, r + 0.014, 0.055, 0.463);
    m.part(14);
    rod(p.tan, [0.85, 0.061, 0.255], [0.85, 1.51, 0.255], 0.063);
    rod(p.night, [0.85, 1.324, 0.255], [0.85, 1.53, 0.255], 0.097);
    shape(
      m,
      p.paper,
      [
        [0.85, 1.49, 0.255, 0.061],
        [0.85, 1.665, 0.255, 0.122],
        [0.805, 1.835, 0.255, 0.061],
        [0.849, 1.959, 0.255, 0.002],
      ],
      true,
    );
    rod(p.ink, [0.805, 1.835, 0.255], [0.849, 1.966, 0.255], 0.067, 0.003);
    m.part(0);
  } else {
    m.part(14);
    block(p.night, 0.638, 0.914, 0.104, 0.086, 0.294, 0.071);
    block(p.gold, 0.638, 1.098, 0.104, 0.091, 0.041, 0.078);
    m.part(0);
  }
  return m;
}
function peach(princess: boolean) {
  const { m, head, ell, feet, rod, crown } = sculpt();
  feet(princess ? p.green : p.berry);
  head(p.blush, 0, 0.842, 0, 0.646, 0.679, 0.614, princess, 0, 0.948);
  for (const s of sides) {
    ell(p.blush, s * 0.298, 0.934, -0.048, 0.427, 0.605, 0.529, 0, 0, -s * 0.203);
    if (princess) {
      sprout(m, 0.377 * s, 1.269, 0, 1.1 * s);
      ell(p.green, s * 0.471, 0.64, -0.381, 0.225, 0.593, 0.195, 0, 0, -0.238 * s);
      blossom(m, s * 0.509, 1.348, 0.207, 0.121, p.paper);
    }
  }
  shape(
    m,
    p.berry,
    Array.from({ length: 11 }, (_, j) => [0, 0.842 + 0.681 * sin(j * 0.142), 0.616 * cos(j * 0.142), 0.014]),
    true,
  );
  if (princess) {
    for (let j = 0; j < 7; j++)
      ell(p.paper, 0.29 * sin((j * tau) / 7), 1.451, 0.286 * cos((j * tau) / 7), 0.155, 0.158, 0.143);
    crown(1.569);
  } else {
    rod(p.brown, [0, 1.446, 0], [0, 1.732, 0], 0.047);
    sprout(m, 0, 1.501, 0, 0.75);
  }
  return m;
}
function reflection() {
  const { m, head, ell, band, crown } = sculpt();
  head(p.azure, 0, 1.219, 0.219, 0.498, 0.34, 0.418, true, 0.019, 0.886);
  band(p.azure, 1.067, 0.84, 0.379, 0.387);
  band(p.white, 1.576, 0.433, 0.381, 0.215);
  crown(1.771);
  for (let i = 0; i < 5; i++)
    band(i % 2 ? p.sky : p.ice, 0.144 + 0.154 * i, 0.107 + i * 0.141, 0.154, 0.248 + i * 0.141);
  ell(p.ice, 0, 0.864, 0, 0.937, 0.053, 0.886);
  for (const s of sides) {
    m.part(13);
    shape(
      m,
      p.azure,
      [
        [s * 0.362, 1.015, 0, 0.145],
        [s * 0.762, 1.057, 0, 0.121],
        [s * 0.834, 1.378, 0, 0.076],
      ],
      true,
    );
    ell(p.ice, s * 0.834, 1.409, 0, 0.121, 0.147, 0.125);
    m.part(0);
    for (let j = 0; j < 3; j++)
      ell(p.white, s * (0.673 + 0.115 * j), 1.524 - 0.057 * j, 0, 0.031, 0.045, 0.036);
  }
  return m;
}

function quartz(lit: boolean) {
  const { m, head, ell, block, rod, crown } = sculpt();
  const edge = lit ? p.cream : p.white,
    stone = lit ? p.gold : p.sky;
  block(p.gray, 0, 0.111, 0, 0.948, 0.114, 0.548);
  ell(p.violet, 0, 0.739, 0, 0.519, 0.606, 0.511);
  for (let i = 0; i < 4; i++)
    ell(i % 2 ? p.gold : p.orange, 0, 0.425 + 0.151 * i, 0.427, 0.301, 0.118, 0.137);
  head(p.violet, 0, 1.376, 0.062, 0.551, 0.431, 0.481, true, -0.037, 0.953, 0.753);
  crown(1.817);
  m.part(15);
  shape(
    m,
    p.indigo,
    [
      [0, 0.569, -0.299, 0.22],
      [0.456, 0.349, -0.572, 0.162],
      [0.811, 0.385, -0.48, 0.114],
      [0.997, 0.642, -0.358, 0.006],
    ],
    true,
  );
  m.part(0);
  for (const s of sides) {
    crystal(m, [s * 0.321, 1.594, 0], [s * 0.609, 2.03, -0.11], 0.114, stone, edge);
    for (let i = 0; i < 4; i++)
      crystal(
        m,
        [s * 0.308, 0.766, -0.163],
        [s * (0.789 + 0.122 * i), 1.691 - 0.184 * i, -0.294 + 0.073 * i],
        0.103,
        stone,
        edge,
      );
    m.part(13);
    ell(p.indigo, s * 0.468, 0.38, 0.137, 0.257, 0.237, 0.303);
    ell(p.violet, s * 0.541, 0.741, 0.247, 0.147, 0.343, 0.16, 0, 0, 0.575 * s);
    for (let j = 0; j < 3; j++)
      rod(
        p.cream,
        [s * (0.351 + 0.102 * j), 0.373, 0.347],
        [s * (0.342 + 0.124 * j), 0.251, 0.519],
        0.058,
        0.004,
      );
    m.part(0);
    if (lit)
      for (let j = 0; j < 3; j++)
        crystal(
          m,
          [s * (0.421 + j * 0.151), 0.223, -0.369],
          [s * (0.716 + j * 0.213), 0.914 - j * 0.183, -0.452],
          0.087,
          p.orange,
          p.gold,
        );
  }
  return m;
}
export const yamanashi = {
  'yamanashi-budoon': () => grapes(false),
  'yamanashi-tawawa-budou': () => grapes(true),
  'yamanashi-houtoun': () => pumpkin(false),
  'yamanashi-atsuatsu-houtou': () => pumpkin(true),
  'yamanashi-suzurin': () => inkstone(false),
  'yamanashi-suzuri-tatsujin': () => inkstone(true),
  'yamanashi-momorin': () => peach(false),
  'yamanashi-hakuto-hime': () => peach(true),
  'yamanashi-midboss-sakasa-fujin': reflection,
  'yamanashi-boss-suisho-ryu': () => quartz(false),
  'yamanashi-boss-suisho-ryu.p0': () => quartz(true),
};
