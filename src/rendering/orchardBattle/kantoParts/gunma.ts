import { p, sides, sin, cos, tau, sculpt } from '../centralParts/parts';
import { shape } from '../heroShape';
import { steam } from './parts';

function silkworm(moth: boolean) {
  const { m, head, rod, ell, loop } = sculpt();
  ell(p.paper, 0, 0.556, 0, 0.418, 0.451, 0.388);
  head(p.white, 0, 1.117, 0.033, 0.48, 0.496, 0.427, false, 0.031, 0.85);
  for (const s of sides) {
    if (moth) {
      ell(p.paper, s * 0.64, 0.685, -0.1, 0.311, 0.477, 0.107, 0, 0, -s * 1.133);
      ell(p.white, s * 0.729, 1.088, -0.092, 0.317, 0.648, 0.122, 0, 0, -s * 0.848);
      for (let j = 0; j < 3; j++)
        ell(
          p.cloud,
          s * (0.678 + 0.113 * j),
          1.392 - 0.131 * j,
          0.027,
          0.025,
          0.198,
          0.026,
          0,
          0,
          -s * (0.51 + j * 0.314),
        );
      rod(p.ochre, [0.144 * s, 1.496, 0.127], [0.449 * s, 1.837, 0.025], 0.034, 0.014);
      for (let j = 0; j < 6; j++)
        rod(
          p.sand,
          [s * (0.16 + 0.052 * j), 1.515 + 0.057 * j, 0.126 - 0.017 * j],
          [s * (0.147 + 0.045 * j), 1.634 + 0.045 * j, 0.126 - 0.017 * j],
          0.017,
        );
      ell(p.cream, s * 0.304, 0.71, 0.203, 0.098, 0.229, 0.11, 0, 0, -s * 0.791);
    } else {
      ell(p.leaf, s * 0.271, 0.116, 0, 0.499, 0.093, 0.413, 0, 0, s * 0.186);
      rod(p.lime, [0, 0.161, 0.36], [0.637 * s, 0.236, 0.143], 0.024);
    }
  }
  if (!moth)
    for (let i = 0; i < 4; i++) loop(i % 2 ? p.cream : p.cloud, 0, 0.504 + 0.092 * i, 0, 0.432, 0.403, 0.026);
  return m;
}

function konjac(heavy: boolean) {
  const { m, head, block, ell, feet } = sculpt();
  const w = heavy ? 0.79 : 0.629;
  feet(p.gray, w * 0.53, 0.81);
  const skin = head(p.silver, 0, 0.814, 0, w, 0.57, 0.494, heavy, 0.026, 0.995, heavy ? 0.24 : 0.428);
  for (let j = 0; j < 41; j++) {
    const x = w * 0.948 * sin(4.11 * j),
      y = 0.829 + 0.51 * cos(1.357 * j);
    if (Math.abs(x) < 0.426 && Math.abs(y - 0.808) < 0.232) continue;
    for (const s of sides) ell(p.slate, x, y, skin(x, y) * s, 0.026, 0.018, 0.019);
  }
  if (heavy) {
    for (const s of sides) {
      block(p.gray, s * 0.855, 0.762, 0, 0.196, 0.291, 0.224);
      block(p.silver, s * 0.943, 0.523, 0.136, 0.223, 0.197, 0.26);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.136;
      shape(
        m,
        p.white,
        [
          [x, 1.288, -0.193, 0.066],
          [x + 0.061, 1.502, -0.032, 0.078],
          [x, 1.543, 0.223, 0.066],
          [x - 0.067, 1.411, 0.433, 0.061],
          [x, 1.277 + 0.055 * cos(i * 2), 0.501, 0.036],
        ],
        true,
        10,
      );
    }
  }
  return m;
}

function cabbage(armored: boolean) {
  const { m, head, ell, rod, feet, band } = sculpt();
  feet(p.green, 0.259);
  head(p.lime, 0, 0.837, 0, 0.645, 0.698, 0.63, armored, 0.084, 0.977);
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10,
      x = sin(a),
      z = cos(a);
    ell(j % 2 ? p.green : p.leaf, x * 0.49, 0.427, z * 0.48, 0.297, 0.32, 0.135, 0.584, a);
    rod(p.sprout, [x * 0.51, 0.277, z * 0.51], [x * 0.738, 0.659, z * 0.738], 0.027, 0.011);
    if (cos(a) < 0.632 || armored) ell(p.leaf, 0.42 * x, 1.363, 0.42 * z, 0.243, 0.331, 0.144, -0.765, a);
  }
  if (armored) {
    band(p.forest, 1.229, 0.679, 0.083);
    for (const s of sides) {
      ell(p.green, 0.727 * s, 0.897, 0, 0.293, 0.251, 0.308);
      ell(p.lime, 0.746 * s, 0.992, 0, 0.265, 0.173, 0.26);
      ell(p.forest, 0.762 * s, 0.566, 0.123, 0.147, 0.233, 0.161);
      rod(p.sprout, [0.053 * s, 1.243, 0.663], [0.341 * s, 1.625, 0.517], 0.087, 0.007);
    }
  }
  return m;
}

function hotSpring() {
  const { m, head, ell, rod, block, band, crown } = sculpt();
  block(p.tan, 0, 0.166, 0, 0.943, 0.155, 0.547);
  block(p.aqua, 0, 0.317, 0, 0.911, 0.031, 0.501);
  for (let j = -4; j <= 4; j++) block(p.brown, j * 0.21, 0.171, 0.553, 0.016, 0.16, 0.024);
  ell(p.ice, 0, 0.789, 0, 0.608, 0.601, 0.445);
  head(p.mint, 0, 1.342, 0, 0.569, 0.487, 0.499, true, 0.011, 1.045);
  band(p.paper, 1.586, 0.537, 0.148);
  ell(p.red, 0, 1.585, 0.537, 0.062, 0.062, 0.014);
  for (const s of sides) {
    ell(p.ice, s * 0.529, 0.962, 0.04, 0.232, 0.372, 0.218, 0, 0, -s * 0.725);
    ell(p.mint, s * 0.73, 0.728, 0.301, 0.166, 0.175, 0.169);
    steam(m, 0.786 * s, 0.331, -0.249, 0.133);
    steam(m, 0.362 * s, 1.608, -0.123, 0.098);
  }
  rod(p.brown, [-0.757, 0.66, 0.472], [0.885, 0.844, 0.472], 0.044);
  block(p.sand, 0.834, 1.074, 0.346, 0.147, 0.77, 0.057);
  for (const x of [0.773, 0.89]) rod(p.tan, [x, 0.487, 0.404], [x, 1.807, 0.404], 0.012);
  crown(1.83, 0.834);
  return m;
}

function daruma(lit: boolean) {
  const { m, ell, rod, flame, crown } = sculpt();
  ell(p.red, 0, 0.917, 0, 0.891, 0.945, 0.78);
  ell(p.cream, 0, 1.164, 0.408, 0.725, 0.545, 0.44);
  for (const s of sides) {
    const x = s * 0.314;
    ell(p.night, x, 1.226, 0.771, 0.195, 0.18, 0.057);
    ell(p.white, x, 1.226, 0.81, 0.169, 0.15, 0.047);
    if (s < 0 || lit) ell(p.ink, x, 1.232, 0.849, 0.097, 0.108, 0.042);
    for (let j = 0; j < 3; j++) {
      ell(
        p.bark,
        s * (0.239 + 0.138 * j),
        1.426 + 0.036 * j,
        0.81 - 0.073 * j,
        0.183,
        0.055,
        0.052,
        0,
        0,
        s * (0.271 + 0.214 * j),
      );
      ell(
        p.bark,
        s * (0.151 + 0.115 * j),
        0.958 - 0.056 * j,
        0.819 - 0.065 * j,
        0.154,
        0.039,
        0.046,
        0,
        0,
        -s * 0.41,
      );
      rod(
        p.gold,
        [s * (0.184 + 0.166 * j), 0.316, 0.583 - j * 0.065],
        [s * (0.256 + 0.161 * j), 0.58, 0.681 - 0.058 * j],
        0.052,
        0.023,
      );
      flame(s * (0.789 + j * 0.122), 0.211, 0.029, lit ? 0.47 - 0.071 * j : 0.201 - 0.028 * j);
    }
  }
  ell(p.brick, 0, 1.044, 0.849, 0.124, 0.041, 0.037);
  crown(1.839, 1.023);
  return m;
}

export const gunma = {
  'gunma-mayumaru': () => silkworm(false),
  'gunma-kinuhane-hime': () => silkworm(true),
  'gunma-purukon': () => konjac(false),
  'gunma-dosshirikon': () => konjac(true),
  'gunma-kyabezukin': () => cabbage(false),
  'gunma-kyabe-yoroi': () => cabbage(true),
  'gunma-midboss-yumomi-daisho': hotSpring,
  'gunma-boss-gankake-daruma': () => daruma(false),
  'gunma-boss-gankake-daruma.p0': () => daruma(true),
};
