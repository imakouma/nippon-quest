import { sculpt, p, sides, cos, sin, tau, blossom, sprout } from '../centralParts/parts';
import { shape } from '../heroShape';
import type { Model, Vec } from '../geometry';
import { crystal } from './parts';

function eagle() {
  const { m, head, ell, rod, feet, crown } = sculpt();
  feet(p.ochre, 0.249);
  ell(p.silver, 0, 0.931, 0, 0.556, 0.796, 0.495);
  head(p.white, 0, 1.636, 0.164, 0.481, 0.429, 0.432, true, 0.036, 0.937);
  shape(
    m,
    p.gold,
    [
      [0, 1.572, 0.539, 0.132],
      [0, 1.538, 0.712, 0.097],
      [0, 1.409, 0.776, 0.02],
    ],
    true,
    10,
  );
  crown(2.088, 1.184, 0.143);
  for (const s of sides) {
    m.part(5);
    ell(p.white, s * 0.717, 1.241, -0.096, 0.521, 0.753, 0.335, -0.099, -0.137 * s, 0.314 * s);
    for (let i = 0; i < 5; i++) {
      const x = 0.434 + i * 0.173,
        y = 1.281 - i * 0.032;
      crystal(
        m,
        [s * x, y, -0.026],
        [s * (x - 0.119), 0.165 + 0.039 * i, -0.368],
        0.162,
        i % 2 ? p.ice : p.sky,
        p.silver,
      );
      ell(p.ice, s * x, y - 0.129, 0.077, 0.134, 0.329, 0.149, -0.181, -0.116 * s, 0.217 * s);
      ell(p.white, s * x, y + 0.111, 0.077, 0.181, 0.294, 0.189, 0, 0, 0.312 * s);
    }
    m.part(0);
    for (let i = 0; i < 4; i++)
      ell(
        p.ice,
        s * 0.159,
        0.588 + i * 0.2,
        0.421 - 0.018 * Math.abs(i - 2),
        0.214,
        0.068,
        0.063,
        0,
        0,
        0.515 * s,
      );
    for (let j = 0; j < 3; j++) {
      const x = (0.143 + 0.104 * j) * s;
      m.part(11);
      rod(p.gold, [x, 0.15, 0.094], [x, 0.04, 0.354], 0.068, 0.011);
      m.part(15);
      ell(p.cloud, x, 0.664, -0.581, 0.104, 0.46, 0.1, 0.811, -0.17 * s);
      m.part(0);
    }
  }
  return m;
}

function shadows() {
  const { m, ell, rod, feet, loop, gem } = sculpt();
  feet(p.night, 0.297, 1.136);
  ell(p.night, 0, 0.762, -0.009, 0.512, 0.638, 0.473);
  ell(p.indigo, 0, 1.469, 0.093, 0.547, 0.442, 0.508);
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.664;
    const x = sin(a),
      y = cos(a),
      z = -0.748 + 0.109 * Math.abs(j);
    const root: Vec = [x * 0.174, 0.541, -0.252];
    const mid: Vec = [x * 0.979, 0.819 + y * 0.681, z];
    const tip: Vec = [x * 1.301, 0.799 + y * 1.118, z + 0.18];
    shape(
      m,
      p.navy,
      [
        [...root, 0.099],
        [x * 0.663, 0.696 + y * 0.523, z + 0.073, 0.172],
        [...mid, 0.172],
        [...tip, 0.002],
      ],
      true,
    );
    shape(
      m,
      p.violet,
      [
        [...mid, 0.175],
        [x * 1.159, 0.813 + y * 0.948, z + 0.088, 0.099],
        [...tip, 0.003],
      ],
      true,
    );
    rod(p.aqua, [j * 0.075, 1.084, 0.368], [j * 0.057, 0.876, 0.475], 0.019);
  }
  for (const s of sides) {
    ell(p.night, s * 0.26, 0.461, 0.197, 0.16, 0.421, 0.196, 0, 0, s * 0.127);
    rod(p.night, [s * 0.29, 1.693, 0.032], [s * 0.538, 2.111, -0.036], 0.226, 0.006, 6);
    rod(p.lavender, [s * 0.34, 1.768, 0.222], [s * 0.521, 2.072, -0.015], 0.093, 0.003, 6);
    ell(p.white, s * 0.215, 1.448, 0.543, 0.128, 0.075, 0.046, 0, 0, s * 0.465);
    ell(s > 0 ? p.aqua : p.red, s * 0.189, 1.44, 0.581, 0.059, 0.061, 0.025);
    ell(p.ink, s * 0.175, 1.426, 0.608, 0.018, 0.047, 0.009);
    ell(p.navy, s * 0.062, 1.293, 0.546, 0.129, 0.078, 0.141);
  }
  ell(p.ink, 0, 1.329, 0.67, 0.068, 0.043, 0.043);
  gem(0, 1.718, 0.526, 0.069, p.red);
  loop(p.gold, 0, 2.093, 0, 0.356, 0.321, 0.027);
  return m;
}

function surveyor() {
  const { m, head, ell, rod, block, gem, band } = sculpt();
  block(p.navy, 0, 0.113, 0, 0.526, 0.108, 0.289);
  ell(p.navy, 0, 0.843, -0.067, 0.44, 0.734, 0.416);
  head(p.navy, 0, 1.574, 0.015, 0.441, 0.406, 0.39, true, 0.026, 0.862);
  band(p.gold, 1.868, 0.434, 0.158, 0.27);
  gem(0, 1.967, 0.02, 0.137, p.ochre);
  rod(p.gold, [0, 1.529, 0.354], [0, 1.369, 0.573], 0.102, 0.01, 5);
  gem(0, 1.079, 0.367, 0.127, p.red);
  for (const s of sides) {
    const color = s < 0 ? p.aqua : p.green;
    for (let i = 0; i < 6; i++) {
      const x = s * (0.195 + 0.164 * i),
        h = 1.67 - 0.157 * Math.abs(i - 3);
      crystal(m, [x, h - 0.213, -0.029], [x * 1.156, 0.309 + i * 0.027, -0.307], 0.155, color, p.ice);
      rod(p.white, [x, h, 0], [x, h - 0.364, -0.033], 0.005, 0.163, 6);
      for (const f of sides) {
        const base = 0.022 + i * 0.166;
        rod(
          f === 1 ? p.gold : p.violet,
          [s * base, 0.375, 0.278],
          [s * (base + f * 0.368), 0.948, 0.254],
          0.016,
        );
      }
    }
    ell(p.navy, 0.209 * s, 0.465, -0.368, 0.164, 0.456, 0.136, 0.615, 0, 0.139 * s);
  }
  return m;
}

function crescent(m: Model, y: number, z: number, scale: number) {
  shape(
    m,
    p.gold,
    Array.from({ length: 19 }, (_, i) => {
      const a = (i * Math.PI) / 18;
      return [
        0.392 * scale * cos(a),
        y - 0.253 * scale * sin(a),
        z - 0.115 * scale * Math.cos(a) ** 2,
        0.003 + 0.071 * scale * sin(a),
      ];
    }),
    true,
    11,
  );
}
function cherries(m: Model, x: number, y: number, z: number) {
  for (const s of sides) {
    m.rod(p.green, [x, y + 0.169, z], [x + s * 0.075, y, z], 0.011);
    m.ell(p.red, x + s * 0.075, y, z, 0.081, 0.081, 0.081);
    m.ell(p.white, x + s * 0.075 - 0.023, y + 0.031, z + 0.065, 0.019, 0.016, 0.011);
  }
}
function winterRelics(parts: ReturnType<typeof sculpt>, y: number, hot: boolean) {
  const { ell, rod, loop, block } = parts;
  const x = 0.926;
  ell(p.night, -x, y, 0.197, 0.246, 0.193, 0.221);
  loop(p.slate, -x, y + 0.176, 0.197, 0.174, 0.193, 0.024, true);
  rod(p.night, [-x - 0.151, y, 0.197], [-x - 0.32, y + 0.148, 0.197], 0.064, 0.052);
  for (let i = 0; i < 12; i++)
    ell(
      hot ? p.red : p.slate,
      -x + 0.242 * sin((i * tau) / 12),
      y,
      0.198 + 0.217 * cos((i * tau) / 12),
      0.026,
      0.028,
      0.024,
    );
  block(p.red, x, y + 0.035, 0.165, 0.258, 0.141, 0.129, 0.586);
  block(p.red, x - 0.188, y + 0.146, 0.274, 0.143, 0.116, 0.129);
  for (const s of sides) {
    ell(p.night, x - 0.188 + s * 0.073, y + 0.179, 0.402, 0.024, 0.025, 0.019);
    ell(p.paper, x - 0.188 + s * 0.096, y + 0.245, 0.279, 0.029, 0.061, 0.034);
    ell(p.night, x + 0.163 * s, y - 0.092, 0.159, 0.054, 0.094, 0.094);
  }
  ell(p.paper, x - 0.188, y + 0.092, 0.395, 0.099, 0.044, 0.034);
}

function winter(stage: 'frost' | 'fire' | 'spring') {
  const parts = sculpt();
  const { m, head, ell, feet, rod, band, block } = parts;
  const hot = stage === 'fire',
    spring = stage === 'spring';
  const y = spring ? 1.083 : 1.622;
  feet(spring ? p.paper : p.azure, spring ? 0.306 : 0.364, 1.226);
  ell(spring ? p.white : p.azure, 0, spring ? 0.608 : 0.834, 0, 0.61, spring ? 0.465 : 0.76, 0.519);
  head(
    spring ? p.paper : p.white,
    0,
    y,
    0.036,
    0.572,
    0.501,
    0.547,
    !spring,
    0.029,
    1.022,
    spring ? 1 : 0.51,
  );
  for (const s of sides) {
    m.part(13);
    ell(p.sky, s * 0.63, spring ? 0.511 : 0.914, -0.05, 0.236, 0.365, 0.297, 0, 0, s * 0.325);
    m.part(0);
    if (!spring) {
      for (let k = 0; k < 3; k++)
        ell(p.ice, s * (0.536 + k * 0.034), 1.345 + 0.192 * k, -0.081, 0.205, 0.233, 0.341);
      rod(p.berry, [s * 0.134, y + 0.034, 0.611], [s * 0.388, y + 0.143, 0.551], 0.048, 0.026);
      rod(p.red, [s * 0.114, y - 0.119, 0.598], [s * 0.336, y - 0.142, 0.549], 0.023, 0.039);
    }
  }
  for (let j = 0; j < 22; j++) {
    const x = sin((tau * j) / 22),
      z = cos((tau * j) / 22);
    const length = z > 0.58 ? 0.159 : 0.495;
    rod(
      j % 2 ? p.sand : p.ochre,
      [0.537 * x, y - 0.305, 0.481 * z],
      [0.763 * x, y - 0.298 - length, 0.591 * z],
      0.046,
      0.067,
    );
  }
  if (spring) {
    sprout(m, 0, y + 0.43, 0, 0.838);
    blossom(m, -0.252, y + 0.412, 0.207, 0.155, p.blush);
    crescent(m, 1.485, 0.442, 0.449);
    block(p.red, 0.538, y, -0.018, 0.117, 0.187, 0.138);
    cherries(m, 0, 0.437, 0.477);
  } else {
    for (let j = 0; j < 6; j++) {
      const a = (tau * (j + 0.5)) / 6;
      crystal(
        m,
        [0.38 * sin(a), 1.942, 0.342 * cos(a)],
        [0.628 * sin(a), 2.401, 0.526 * cos(a)],
        0.143,
        p.sky,
        p.ice,
      );
      rod(hot ? p.gold : p.ice, [0, 0.819, 0.59], [0.236 * sin(a), 0.819 + 0.236 * cos(a), 0.59], 0.032);
      for (const s of sides)
        rod(
          hot ? p.gold : p.ice,
          [0.142 * sin(a), 0.819 + 0.142 * cos(a), 0.59],
          [0.208 * sin(a + s * 0.366), 0.819 + 0.208 * cos(a + s * 0.366), 0.59],
          0.02,
        );
    }
    band(p.gold, 1.962, 0.512, 0.074);
    crescent(m, 2.194, 0.534, 1.207);
    for (let j = -2; j <= 2; j++)
      rod(p.ice, [0.119 * j, 1.363, 0.519], [0.127 * j, 1.018 + 0.079 * Math.abs(j), 0.581], 0.087, 0.003);
    ell(p.navy, 0, 0.819, 0.486, 0.288, 0.291, 0.087);
    band(p.navy, 0.43, 0.543, 0.105);
    cherries(m, -0.204, 0.393, 0.531);
    m.part(13);
    for (const s of sides) {
      if (s > 0 && hot) {
        for (let j = 0; j < 3; j++) parts.flame(0.783 + 0.114 * j, 0.883, 0.039, 0.262 - 0.041 * j);
      } else crystal(m, [s * 0.622, 0.967, 0], [s * 0.813, 1.745, 0], 0.224, p.azure, p.ice);
    }
    m.part(0);
  }
  m.part(14);
  winterRelics(parts, spring ? 0.193 : 0.587, hot);
  m.part(0);
  return m;
}

function numbers(sunrise: boolean) {
  const { m, band, feet, head, ell, rod, block } = sculpt();
  feet(p.azure, 0.456, 1.199);
  block(p.blue, 0, 0.738, 0, 0.693, 0.501, 0.477);
  head(p.paper, 0, 1.534, 0, 0.581, 0.491, 0.469, true, 0.015, 1.054, 0.387);
  band(p.gold, 1.968, 0.487, 0.064);
  crescent(m, 2.259, 0.479, 1.302);
  for (const s of sides) {
    crystal(m, [s * 0.583, 1.072, -0.116], [s * 0.849, 1.943, -0.175], 0.256, p.sky, p.ice);
    m.part(13);
    ell(p.orange, s * 0.798, 0.89, -0.032, 0.217, 0.375, 0.246, 0, 0, 0.349 * s);
    m.part(14);
    block(p.paper, s * 0.906, 0.594, 0.121, 0.206, 0.192, 0.219);
    m.part(0);
    rod(p.red, [s * 0.134, 1.562, 0.506], [s * 0.36, 1.678, 0.477], 0.051, 0.038);
    crystal(m, [s * 0.428, 1.731, -0.232], [s * 0.601, 2.195, -0.266], 0.138, p.blue, p.sky);
  }
  block(p.cloud, 0, 0.806, 0.484, 0.501, 0.326, 0.066);
  band(p.gold, 0.414, 0.669, 0.084);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.236;
    rod(p.ochre, [x, 0.546, 0.564], [x, 1.045, 0.564], 0.022);
    for (let i = 0; i <= j; i++)
      ell(sunrise ? p.gold : p.red, x, 0.627 + i * 0.127 + (sunrise ? 0.097 : 0), 0.568, 0.109, 0.061, 0.074);
  }
  if (sunrise)
    for (let j = -2; j <= 2; j++)
      crystal(
        m,
        [0.278 * j, 1.146, -0.39],
        [0.549 * j, 2.521 - 0.213 * Math.abs(j), -0.531],
        0.138,
        p.vermilion,
        p.gold,
      );
  return m;
}
export const guardians = {
  'hokkaido-islandboss-shirogane-oowashi': eagle,
  'kanto-islandboss-nanatsu-kage': shadows,
  'koshinetsu-islandboss-senrin-utsuro': surveyor,
  'koshinetsu-boss': () => numbers(false),
  'koshinetsu-boss.p0': () => numbers(true),
  'tohoku-boss-rokufuyu': () => winter('frost'),
  'tohoku-boss-rokufuyu.p0': () => winter('fire'),
  'tohoku-boss-rokufuyu.p1': () => winter('spring'),
};
