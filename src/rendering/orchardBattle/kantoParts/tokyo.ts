import { p, sides, sin, cos, tau, sculpt, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';
import { steam } from './parts';

function radish(samurai: boolean) {
  const { m, ell, rod, head, band } = sculpt();
  head(p.white, 0, 0.972, 0, 0.391, 0.684, 0.365, samurai, 0.094, 0.786);
  shape(m, p.white, [
    [0.131, 0.037, 0, 0.005],
    [0.009, 0.139, 0, 0.072],
    [0, 0.382, 0, 0.19],
    [0, 0.675, 0, 0.346],
  ]);
  band(p.sprout, 1.474, 0.303, 0.218, 0.205);
  for (let i = -1; i <= 1; i++) {
    ell(
      i ? p.leaf : p.green,
      i * 0.226,
      1.794,
      0.012,
      0.123,
      0.362,
      0.092,
      0,
      0,
      -i * (samurai ? 1.043 : 0.808),
    );
  }
  for (const s of sides) {
    m.part(13);
    rod(p.white, [s * 0.307, 0.946, 0], [s * 0.592, 0.797, 0.097], 0.084, 0.071);
    m.part(14);
    ell(p.white, s * (samurai ? 0.471 : 0.606), 0.717, 0.154, 0.125, 0.093, 0.123);
    m.part(0);
    if (samurai) {
      rod(p.green, [s * 0.238, 0.701, 0.182], [s * 0.565, 1.006, 0.076], 0.124, 0.081);
      ell(p.forest, 0.132 * s, 0.418, 0, 0.243, 0.245, 0.321, 0, 0, 0.25 * s);
    }
  }
  if (samurai) {
    band(p.red, 1.633, 0.184, 0.096);
    band(p.ochre, 0.644, 0.369, 0.089);
    m.part(14);
    rod(p.navy, [-0.378, 0.709, 0.217], [-0.823, 0.904, -0.144], 0.04);
    ell(p.gold, -0.578, 0.796, 0.042, 0.035, 0.112, 0.098, 0, 0.607, 0.248);
    m.part(0);
  }
  return m;
}

function cutGlass(helm: boolean) {
  const { m, head, rod, ell, band, gem, loop } = sculpt();
  band(p.ice, 0.152, 0.596, 0.16, 0.572);
  head(p.blue, 0, 0.787, 0, 0.593, 0.678, 0.596, helm, 0.016, 0.982, 0.57);
  for (let j = 0; j < 2; j++) {
    const y = j ? 1.074 : 0.241;
    band(j && helm ? p.berry : p.azure, y + 0.143, 0.625, 0.326, 0.628);
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16;
      for (const s of sides) {
        const b = a + (s * tau) / 16;
        rod(p.ice, [0.628 * sin(a), y, 0.628 * cos(a)], [0.628 * sin(b), y + 0.279, 0.628 * cos(b)], 0.014);
      }
    }
  }
  band(p.ice, 1.444, 0.657, 0.071);
  band(p.navy, 1.486, 0.546, 0.013);
  if (helm) {
    ell(p.red, 0, 1.499, 0, 0.695, 0.196, 0.693);
    gem(0, 1.739, 0, 0.122, p.gold);
  }
  loop(p.gold, 0, 0.493, 0, helm ? 0.874 : 0.669, helm ? 0.867 : 0.677, 0.04);
  for (const s of sides) {
    for (let j = 0; j < 3; j++)
      gem(s * (0.743 + 0.112 * sin(j * 3.81)), 0.409 + j * 0.491, 0.133, 0.075, j % 2 ? p.gold : p.white);
  }
  return m;
}

function glider(moon: boolean) {
  const { m, head, ell, gem, loop } = sculpt();
  const skin = moon ? p.bark : p.tan;
  const span = moon ? 1.108 : 0.91;
  ell(skin, 0, 0.832, 0, 0.474, 0.608, 0.393);
  ell(p.beige, 0, 0.751, 0.205, 0.363, 0.465, 0.245);
  m.part(15);
  shape(
    m,
    skin,
    [
      [0, 0.461, -0.136, 0.139],
      [0.118, 0.301, -0.414, 0.22],
      [0.572, 0.232, -0.462, 0.228],
      [0.874, 0.424, -0.391, 0.154],
      [0.968, 0.662, -0.251, 0.014],
    ],
    true,
  );
  m.part(0);
  for (const s of sides) {
    // A single concave web stretched between the wrists and ankles.
    m.part(5);
    shape(
      m,
      skin,
      Array.from({ length: 11 }, (_, i) => {
        const t = (i - 5) / 5;
        const w = span * (0.8 + 0.22 * t * t);
        return [s * 0.49 * w, 0.887 + t * 0.546, 0, 0.51 * w, Math.abs(t) === 1 ? 0.001 : 0.094];
      }),
    );
    for (const t of sides) ell(p.brown, s * span, 0.896 + t * 0.558, 0.032, 0.141, 0.134, 0.128);
    m.part(0);
    ell(skin, s * 0.358, 1.615, 0.132, 0.127, 0.169, 0.125, 0, 0, -0.51 * s);
    ell(p.blush, s * 0.376, 1.631, 0.213, 0.063, 0.105, 0.052, 0, 0, -0.51 * s);
  }
  head(skin, 0, 1.29, 0.172, 0.541, 0.441, 0.456, moon, 0.038, 1.065);
  for (const s of sides)
    ell(p.cream, s * 0.345, 1.141, 0.482, 0.148, 0.053, 0.059, 0.052, 0.54 * s, 0.351 * s);
  ell(p.bark, 0, 1.235, 0.629, 0.061, 0.041, 0.039);
  m.part(19);
  loop(p.mint, 0, 0.215, 0, 0.642, 0.422, 0.023);
  m.part(0);
  if (moon) {
    shape(
      m,
      p.gold,
      [
        [-0.75, 1.106, -0.319, 0.001],
        [-1.015, 1.458, -0.319, 0.08],
        [-1.071, 1.896, -0.319, 0.145],
        [-0.83, 2.198, -0.319, 0.13],
        [-0.414, 2.305, -0.319, 0.013],
      ],
      true,
    );
    for (let j = 0; j < 4; j++) gem(-0.315 + 0.462 * j, 1.981 + 0.18 * cos(j), -0.125, 0.083, p.yellow);
  }
  return m;
}

function radio() {
  const { m, block, rod, ell, band, crown } = sculpt();
  for (const s of sides) {
    block(p.brick, 0.496 * s, 0.098, 0, 0.223, 0.104, 0.302);
    for (const t of sides) {
      const pt = (i: number): [number, number, number] => [
        s * (0.569 - i * 0.087),
        0.147 + i * 0.287,
        t * (0.249 - 0.024 * i),
      ];
      for (let i = 0; i < 3; i++) {
        const color = i === 1 ? p.white : p.vermilion;
        const [x, y, z] = pt(i + 1);
        rod(color, pt(i), [x, y, z], 0.061);
        rod(color, pt(i), [-x, y, z], 0.024);
        rod(color, pt(i), [x, y, -z], 0.023);
      }
    }
    rod(p.red, [0.389 * s, 0.916, 0], [s * 0.815, 0.743, 0.126], 0.121);
    block(p.white, s * 0.814, 0.633, 0.199, 0.149, 0.193, 0.155);
    for (let j = 0; j < 3; j++)
      ell(p.sky, s * (0.421 + 0.144 * j), 1.753, 0, 0.042, 0.124 + 0.066 * j, 0.069);
  }
  block(p.paper, 0, 1.127, 0, 0.595, 0.222, 0.397);
  block(p.night, 0, 1.124, 0, 0.603, 0.148, 0.41);
  for (const s of sides) ell(p.yellow, s * 0.235, 1.129, 0.411, 0.119, 0.052, 0.026, 0, 0, s * 0.245);
  for (let j = 0; j < 5; j++)
    band(j % 2 ? p.paper : p.vermilion, 1.414 + j * 0.188, 0.217 - 0.039 * j, 0.192, 0.178 - 0.039 * j);
  crown(1.403, 1.024);
  ell(p.red, 0, 2.27, 0, 0.052, 0.058, 0.052);
  return m;
}

function volcano(eruption: boolean) {
  const { m, block, ell, rod, head, band, flame, crown } = sculpt();
  const basalt = eruption ? p.brick : p.slate,
    magma = eruption ? p.yellow : p.vermilion;
  block(p.night, 0, 0.76, 0, 0.722, 0.492, 0.477);
  head(basalt, 0, 1.335, 0.055, 0.644, 0.471, 0.568, true, 0.025, 1.162, 0.385);
  band(basalt, 1.759, 0.683, 0.32, 0.367);
  band(magma, 1.925, 0.354, 0.024);
  for (const s of sides) {
    block(basalt, s * 0.394, 0.283, 0, 0.299, 0.273, 0.358);
    block(basalt, s * 0.822, 1.064, 0, 0.318, 0.299, 0.372);
    block(p.night, s * 0.988, 0.629, 0.141, 0.27, 0.295, 0.321);
    blossom(m, s * 0.874, 1.119, 0.376, 0.205, p.red);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.244 + 0.13 * (j % 2)),
        y = 0.344 + 0.201 * j;
      rod(magma, [x, y, 0.493], [0.616 * s - x, y + 0.204, 0.494], 0.035);
    }
    steam(m, 0.328 * s, 1.839, -0.069, 0.105);
    if (eruption) {
      flame(s * 0.946, 1.239, 0, 0.272);
      ell(p.white, s * 0.266, 1.357, 0.629, 0.08, 0.086, 0.023);
    }
  }
  crown(1.973, 1.096);
  return m;
}

export const tokyo = {
  'tokyo-nerikon': () => radish(false),
  'tokyo-daikon-zamurai': () => radish(true),
  'tokyo-kirariko': () => cutGlass(false),
  'tokyo-kagayakiriko': () => cutGlass(true),
  'tokyo-musasabyun': () => glider(false),
  'tokyo-tsukiyo-musasabi': () => glider(true),
  'tokyo-midboss-denpa-oh': radio,
  'tokyo-boss-mihara-no-nushi': () => volcano(false),
  'tokyo-boss-mihara-no-nushi.p0': () => volcano(true),
};
