import { sculpt, p, sides, sin, cos, tau } from './parts';
import { shape } from '../heroShape';

function shachi(shining: boolean) {
  const { m, head, ell, block, rod, crown, gem } = sculpt();
  const gold = shining ? p.cream : p.gold;
  block(p.navy, 0, 0.23, 0, 0.99, 0.188, 0.532);
  block(gold, 0, 0.334, 0, 1.031, 0.066, 0.57);
  for (let j = -4; j <= 4; j++) rod(p.ochre, [j * 0.21, 0.4, 0.58], [j * 0.21, 0.413, -0.58], 0.07);
  shape(m, p.ochre, [
    [0, 0.373, -0.22, 0.311],
    [0.121, 0.718, -0.353, 0.412],
    [0.366, 1.112, -0.57, 0.326],
    [0.361, 1.494, -0.62, 0.186],
    [0.241, 1.745, -0.54, 0.113],
  ]);
  for (const s of sides) {
    ell(gold, 0.23 + 0.173 * s, 1.861, -0.53, 0.14, 0.343, 0.081, 0, 0, -0.644 * s);
    for (let j = 0; j < 3; j++)
      ell(
        j === 0 ? p.ochre : gold,
        s * (0.706 + 0.07 * j),
        0.936 + 0.115 * j,
        0.043,
        0.139,
        0.339,
        0.087,
        0,
        0,
        -s * (0.91 - 0.164 * j),
      );
    rod(p.gold, [0.7 * s, 0.353, 0.33], [0.701 * s, 0.705, 0.365], 0.132, 0.051);
    rod(p.ochre, [s * 0.622, 1.145, 0.108], [s * 0.956, 1.512, 0.073], 0.092, 0.009);
    if (shining) gem(1.002 * s, 1.543, 0.081, 0.087, p.yellow);
  }
  head(gold, 0, 1.086, 0.202, 0.709, 0.553, 0.604, true, 0.111, 1.34, 0.8);
  block(p.night, 0, 0.825, 0.742, 0.323, 0.117, 0.093, 0.75);
  for (let i = -2; i <= 2; i++)
    rod(p.paper, [i * 0.097, 0.917, 0.828], [i * 0.097, 0.825, 0.845], 0.036, 0.004);
  crown(1.684, 0.94, 0.246);
  return m;
}
function lobster(molten: boolean) {
  const { m, head, rod, ell, crown, talon, gem } = sculpt();
  for (let i = 0; i < 4; i++) {
    const r = 0.39 + 0.051 * i;
    ell(i % 2 ? p.brick : p.vermilion, 0, 0.208 + 0.18 * i, -0.232 + 0.066 * i, r, 0.214, r * 0.843);
    ell(p.red, 0, 0.251 + 0.18 * i, -0.23 + 0.066 * i, r * 1.025, 0.098, r * 0.91);
  }
  for (const s of sides) {
    ell(p.brick, 0.245 * s, 0.092, -0.508, 0.264, 0.095, 0.415, 0, -s * 0.442);
    for (let j = 0; j < 3; j++) {
      m.walkingLeg(j);
      const y = 0.294 + j * 0.185;
      rod(p.red, [s * 0.394, y, -0.111], [s * 0.784, y - 0.131, 0.236 - j * 0.226], 0.072, 0.04);
      rod(
        p.brick,
        [s * 0.784, y - 0.131, 0.236 - j * 0.226],
        [s * 0.877, y - 0.266, 0.126 - j * 0.226],
        0.048,
        0.013,
      );
    }
    m.part(0);
    rod(p.brick, [s * 0.441, 0.645, 0.091], [s * 0.848, 0.817, 0.306], 0.139, 0.106);
    talon(s, 0.892, 0.888, 0.344, molten ? 1.56 : 1.19);
    shape(
      m,
      p.brick,
      [
        [s * 0.284, 1.522, 0.12, 0.062],
        [s * 0.486, 1.769, 0.154, 0.05],
        [s * 0.92, 1.997, 0.062, 0.028],
        [s * 1.187, 2.039, -0.032, 0.004],
      ],
      true,
      9,
    );
    if (molten)
      for (let j = 0; j < 3; j++) gem(s * (0.812 + j * 0.121), 1.381 + j * 0.128, 0.325, 0.062, p.cream);
  }
  head(p.red, 0, 1.248, 0, 0.627, 0.466, 0.55, true, 0.011, 1.17, 0.71);
  for (let j = -1; j <= 1; j++)
    rod(molten ? p.gold : p.vermilion, [j * 0.19, 1.521, 0.243], [j * 0.211, 1.71, 0.408], 0.125, 0.012);
  crown(1.733, 1.01);
  return m;
}
function catfish(flood: boolean) {
  const { m, head, ell, crown, surf, rod, loop } = sculpt();
  surf(1.081);
  ell(p.night, 0, 0.54, -0.139, 0.63, 0.466, 0.773);
  shape(
    m,
    p.slate,
    [
      [0.171, 0.318, -0.428, 0.31],
      [0.556, 0.505, -0.755, 0.231],
      [0.821, 0.893, -0.78, 0.119],
      [0.953, 1.059, -0.589, 0.052],
    ],
    true,
  );
  for (const s of sides) {
    ell(p.slate, 0.959 + 0.096 * s, 1.15, -0.655, 0.097, 0.229, 0.096, 0, 0, -0.676 * s);
    ell(p.slate, 0.771 * s, 0.533, 0.129, 0.334, 0.131, 0.214, 0, 0.26 * s, 0.255 * s);
  }
  head(p.night, 0, 1.041, 0.11, 0.823, 0.57, 0.632, true, 0.104, 1.212, 0.747);
  ell(p.blush, 0, 0.783, 0.67, 0.441, 0.069, 0.059);
  for (const s of sides) {
    shape(
      m,
      p.night,
      [
        [s * 0.323, 0.83, 0.633, 0.038],
        [s * 0.818, 0.904, 0.693, 0.042],
        [s * 1.033, 1.212, 0.519, 0.03],
        [s * 1.111, 1.391, 0.227, 0.009],
      ],
      true,
      12,
    );
    if (flood) {
      loop(p.ice, s * 0.872, 1.121, 0.601, 0.193, 0.092, 0.034);
      ell(p.gold, s * 0.267, 1.145, 0.737, 0.063, 0.091, 0.024);
      ell(p.ice, s * 0.284, 1.182, 0.761, 0.019, 0.022, 0.012);
      for (let i = 0; i < 3; i++)
        rod(
          p.sky,
          [s * (0.75 + 0.096 * i), 0.156, 0.098],
          [s * (0.767 + 0.11 * i), 0.367 + 0.137 * i, -0.083],
          0.086,
          0.021,
        );
    }
  }
  crown(1.631, 1.024, 0.101);
  return m;
}
function dragon(tide: boolean) {
  const { m, head, ell, rod, crown, surf, block, gem } = sculpt();
  surf(1.109);
  ell(p.sand, 0, 0.551, 0.034, 0.677, 0.479, 0.607);
  for (let i = -2; i <= 2; i++) ell(p.beige, 0, 0.562 + i * 0.091, 0.132, 0.514, 0.069, 0.52);
  for (const s of sides) {
    shape(
      m,
      p.brown,
      [
        [s * 0.253, 1.394, -0.108, 0.097],
        [s * 0.51, 1.664, -0.127, 0.075],
        [s * 0.777, 1.747, -0.182, 0.053],
        [s * 0.969, 1.912, -0.13, 0.005],
      ],
      true,
    );
    rod(p.sand, [s * 0.643, 1.706, -0.153], [s * 0.569, 1.945, -0.151], 0.062, 0.002);
    for (let j = 0; j < 4; j++) {
      const x = s * (0.715 + 0.123 * sin(0.82 * j));
      ell(j % 2 ? p.green : p.forest, x, 0.489 + 0.222 * j, -0.091, 0.246, 0.201, 0.354);
      ell(p.leaf, x, 0.552 + 0.222 * j, -0.096, 0.23, 0.08, 0.312);
      if (tide) gem(x, 0.527 + 0.222 * j, 0.262, 0.063, p.mint);
    }
  }
  head(p.tan, 0, 1.252, 0.116, 0.625, 0.541, 0.557, true, 0.031, 1.142, 0.72);
  block(p.beige, 0, 1.05, 0.58, 0.342, 0.165, 0.216, 0.72);
  block(p.bark, 0, 1.009, 0.794, 0.142, 0.037, 0.017);
  for (const s of sides) ell(p.brown, s * 0.095, 1.124, 0.78, 0.038, 0.036, 0.023);
  if (tide) for (let i = 0; i < 7; i++) ell(p.ice, (i - 3) * 0.292, 0.285, 0.43, 0.157, 0.107, 0.083);
  crown(1.83, 1.1, 0.058);
  return m;
}
function stone(emerged: boolean) {
  const { m, head, block, rod, crown, surf } = sculpt();
  surf(1.126);
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const a = 0.93 + i * 0.823;
      const x = s * 0.77 * sin(a),
        z = 0.613 * cos(a);
      rod(p.night, [x * 0.52, 0.726, z], [x, 0.512, z], 0.224, 0.194, 7);
      block(p.slate, x, 0.393, z, 0.261, 0.219, 0.243, 0.414);
      for (let j = -1; j <= 1; j++) block(p.gray, x + j * 0.129, 0.335, z + 0.168, 0.061, 0.081, 0.117);
    }
  }
  head(p.slate, 0, 1.039, 0.035, 0.656, 0.662, 0.639, true, 0.055, 1.135, 0.294);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    rod(
      p.gray,
      [0.662 * sin(a), 0.677, 0.668 * cos(a)],
      [0.662 * sin(a), 1.584, 0.668 * cos(a)],
      0.046,
      0.055,
      6,
    );
  }
  block(emerged ? p.teal : p.navy, 0, 1.617, 0.031, 0.769, 0.119, 0.751);
  for (const s of sides) {
    block(p.gray, s * 0.458, 1.372, 0.658, 0.164, 0.055, 0.062);
    if (emerged) rod(p.gold, [s * 0.45, 1.646, -0.441], [s * 0.794, 1.873, -0.492], 0.082, 0.004);
  }
  if (emerged) block(p.lime, 0, 1.701, 0.041, 0.63, 0.088, 0.618, 0.53);
  crown(1.804, 1.028);
  return m;
}
function castle(brilliant: boolean) {
  const { m, head, block, crown, rod } = sculpt();
  for (const s of sides) {
    block(p.tan, 0.535 * s, 0.318, 0.011, 0.41, 0.316, 0.556, 0.317);
    for (let i = 0; i < 3; i++)
      block(p.sand, (0.429 + i * 0.124) * s, 0.229 + i * 0.126, 0.559, 0.122, 0.049, 0.019);
  }
  for (let j = 0; j < 3; j++) {
    const w = 0.944 - j * 0.146,
      y = 0.71 + j * 0.382;
    if (j === 2) head(p.paper, 0, y, 0, w, 0.264, 0.436, true, 0.013, 0.972, 0.167);
    else block(j === 1 ? p.cloud : p.paper, 0, y, 0, w, 0.261, 0.546 - j * 0.055, 0.164);
    for (const s of sides) {
      for (let i = -2; i <= 2; i++) block(p.navy, s * w, y, 0.118 * i, 0.027, 0.048, 0.026);
      if (j !== 2)
        for (let i = 1; i < 4; i++)
          block(p.denim, s * i * w * 0.274, y, 0.539 - j * 0.051, 0.047, 0.053, 0.03);
      rod(
        brilliant ? p.gold : p.ochre,
        [s * w, y + 0.182, 0.01],
        [s * (w + 0.173), y + 0.463, 0.02],
        0.102,
        0.021,
      );
      if (brilliant) rod(p.cream, [s * 0.241, y, -0.44], [s * 1.267, y + 0.243, -0.53], 0.091, 0.003);
    }
    block(p.slate, 0, y + 0.195, 0, w + 0.102, 0.055, 0.665 - j * 0.057, 0.23);
    block(p.night, 0, y + 0.152, 0, w + 0.132, 0.032, 0.692 - j * 0.053, 0.225);
  }
  block(p.night, 0, 0.448, 0.557, 0.206, 0.279, 0.059);
  crown(1.812, 1.178);
  return m;
}
export const aquaticKings = {
  'aichi-boss-kinshachi-ou': shachi,
  'mie-boss-iseebi-taisho': lobster,
  'shiga-boss-dainamazu': catfish,
  'kyoto-boss-amano-hiryu': dragon,
  'osaka-boss-takoishi-daio': stone,
  'hyogo-boss-shirasagi-tenshu': castle,
};
