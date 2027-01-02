import { p, sides, sin, cos, tau, sculpt } from '../centralParts/parts';
import { plumage, steam } from './parts';

function shoal(sardine: boolean) {
  const { m, ell, head, rod } = sculpt();
  const skin = sardine ? p.silver : p.ice;
  ell(skin, 0, 0.847, -0.227, 0.864, 0.362, 0.398);
  head(p.paper, 0, 0.809, 0.079, 0.613, 0.391, 0.36, sardine, 0.01, 0.908);
  ell(sardine ? p.blue : p.white, 0, 1.109, -0.155, 0.714, 0.163, 0.329);
  for (const s of sides) {
    ell(p.sky, 0.747 + s * 0.113, 0.863 + s * 0.156, -0.216, 0.267, 0.115, 0.086, 0, 0, s * 0.637);
    ell(skin, s * 0.492, 0.648, 0.153, 0.254, 0.113, 0.109, 0, 0, -s * 0.482);
  }
  for (let j = 0; j < (sardine ? 9 : 4); j++) {
    const a = (j * tau) / (sardine ? 9 : 4) + 0.423;
    const x = 0.959 * cos(a),
      y = 0.846 + 0.682 * sin(a),
      z = 0.523 * sin(a * 2),
      s = sin(a) < 0 ? 1 : -1;
    ell(skin, x, y, z, 0.157, 0.062, 0.071);
    rod(p.sky, [x - 0.114 * s, y, z], [x - 0.216 * s, y, z], 0.018, 0.063, 6);
    ell(p.ink, x + 0.078 * s, y + 0.014, z + 0.056, 0.019, 0.019, 0.017);
  }
  if (sardine)
    for (let j = -3; j <= 3; j++)
      ell(p.navy, j * 0.148, 1.122 - 0.011 * j * j, 0.298 - 0.016 * j * j, 0.034, 0.031, 0.039);
  return m;
}

function puzzleBox(castle: boolean) {
  const { m, block, head, rod, feet } = sculpt();
  if (castle) {
    for (const s of sides) {
      block(p.brown, s * 0.341, 0.202, 0, 0.195, 0.194, 0.245);
      for (let i = 0; i < 2; i++)
        block(i ? p.tan : p.brown, s * (0.755 + i * 0.123), 0.914 - i * 0.297, 0.016, 0.173, 0.174, 0.204);
    }
    for (let i = 0; i < 2; i++) {
      const y = 1.517 + i * 0.376,
        w = 0.522 - i * 0.132;
      block(p.paper, 0, y, 0, w, 0.188, w * 0.807);
      block(p.night, 0, y + 0.141, 0, w + 0.128, 0.061, w * 0.976);
      for (let j = -1; j <= 1; j++)
        for (const s of sides) block(p.navy, j * 0.212, y - 0.031, s * w * 0.807, 0.048, 0.061, 0.027);
    }
  } else {
    feet(p.brown, 0.377);
    block(p.brown, 0.715, 0.698, 0.024, 0.196, 0.185, 0.301);
    block(p.sand, 0.89, 0.698, 0.037, 0.068, 0.13, 0.14);
  }
  head(p.sand, 0, 0.811, 0, 0.668, 0.556, 0.518, castle, 0.027, 0.945, 0.173);
  for (const s of sides) {
    for (const y of [0.374, 1.242]) {
      block(p.brown, 0, y, 0, 0.694, 0.123, 0.54, 0.151);
      for (let j = -3; j <= 3; j++) {
        const x = 0.176 * j,
          c = j % 2 ? p.beige : p.amber;
        rod(c, [x - 0.079, y - 0.085, s * 0.546], [x, y + 0.085, s * 0.546], 0.002, 0.078, 4);
        rod(p.tan, [s * 0.699, y - 0.091, x * 0.741], [s * 0.699, y + 0.091, x * 0.741], 0.048, 0.019, 4);
      }
    }
    block(p.brown, s * 0.572, 0.809, 0, 0.053, 0.319, 0.529);
  }
  if (!castle)
    for (let j = -3; j <= 3; j++) block(j % 2 ? p.tan : p.beige, j * 0.158, 1.369, 0, 0.069, 0.021, 0.411);
  return m;
}

function kite(soaring: boolean) {
  const { m, head, ell, rod, loop } = sculpt();
  plumage(m, p.brown, p.bark, 0.988, soaring ? 1.16 : 1, soaring);
  ell(p.brown, 0, 0.809, 0, 0.377, 0.531, 0.32);
  ell(p.sand, 0, 0.746, 0.128, 0.302, 0.416, 0.227);
  for (const s of sides) {
    m.part(15);
    ell(p.bark, s * 0.143, 0.379, -0.197, 0.147, 0.362, 0.084, 0.169, 0, s * 0.307);
    m.part(11);
    for (let j = -1; j <= 1; j++)
      rod(
        p.orange,
        [s * 0.135 + 0.039 * j, 0.487, 0.111],
        [s * 0.156 + 0.059 * j, 0.317, 0.253],
        0.036,
        0.023,
      );
    m.part(0);
    for (let j = 0; j < 3; j++)
      ell(p.brown, s * 0.109, 0.584 + j * 0.127, 0.332, 0.024, 0.082, 0.027, 0, 0, -0.654 * s);
  }
  head(p.tan, 0, 1.237, 0.128, 0.391, 0.35, 0.355, soaring, 0.046, 0.799);
  rod(p.gold, [0, 1.252, 0.47], [0, 1.169, 0.622], 0.092, 0.067);
  rod(p.bark, [0, 1.17, 0.622], [0, 1.068, 0.612], 0.07, 0.009);
  m.part(19);
  loop(p.mint, 0, 0.163, 0, 0.632, 0.291, 0.025);
  if (soaring) loop(p.white, 0, 0.28, 0, 0.84, 0.401, 0.019);
  m.part(0);
  return m;
}

function egg() {
  const { m, head, ell, rod, block, crown } = sculpt();
  head(p.night, 0, 0.947, 0, 0.675, 0.831, 0.657, true, 0.032, 1.152);
  ell(p.gray, -0.364, 1.411, 0.359, 0.075, 0.173, 0.038, 0, -0.56, -0.354);
  for (const s of sides) {
    block(p.slate, 0.348 * s, 0.187, 0, 0.231, 0.166, 0.299);
    rod(p.gray, [s * 0.549, 0.967, 0], [s * 0.858, 0.612, 0.078], 0.149, 0.169, 7);
    block(p.slate, s * 0.862, 0.676, 0.117, 0.194, 0.202, 0.216, 0.553);
    for (let j = 0; j < 3; j++)
      ell(p.yellow, s * (0.744 + 0.106 * j), 0.647 + 0.101 * cos(2 * j), 0.326, 0.042, 0.061, 0.033);
    steam(m, s * 0.174, 1.699, -0.054, 0.126);
  }
  ell(p.white, 0, 1.674, 0, 0.344, 0.102, 0.333);
  for (let j = -2; j <= 2; j++)
    rod(
      p.white,
      [j * 0.107, 1.691, 0.229],
      [j * 0.127, 1.52 + 0.054 * cos(j * 4), 0.449 - 0.042 * j * j],
      0.098,
      0.006,
    );
  crown(1.773, 0.936);
  return m;
}

function lion(festival: boolean) {
  const { m, ell, block, flame, gem, loop } = sculpt();
  ell(p.red, 0, 0.81, -0.429, 0.722, 0.659, 0.752);
  for (let j = 0; j < 4; j++) {
    const a = 0.57 + j * 0.332;
    for (let k = -3; k <= 3; k++) {
      const x = 0.697 * sin(k * 0.434),
        r = cos(k * 0.434);
      ell(
        j % 2 ? p.gold : p.brick,
        x,
        0.824 + 0.644 * r * cos(a),
        -0.424 - 0.744 * r * sin(a),
        0.144,
        0.139,
        0.121,
      );
    }
  }
  block(p.red, 0, 1.242, 0.189, 0.773, 0.567, 0.592, 0.699);
  block(p.night, 0, 0.918, 0.755, 0.612, 0.183, 0.14, 0.76);
  block(p.brick, 0, 0.764, 0.739, 0.612, 0.078, 0.183, 0.664);
  for (let i = -4; i <= 4; i++) {
    block(p.cream, i * 0.117, 1.034, 0.891, 0.053, 0.046, 0.023);
    ell(p.paper, i * 0.115, 0.598 + 0.028 * Math.abs(i), 0.77, 0.09, 0.205, 0.084, 0, 0, 0.104 * i);
  }
  for (const s of sides) {
    for (const z of [0.221, -0.786]) {
      m.part(z > 0 ? 12 : 11);
      ell(p.red, s * 0.496, 0.371, z, 0.212, 0.341, 0.219);
      for (let i = -1; i <= 1; i++) ell(p.paper, s * 0.493 + i * 0.144, 0.247, z, 0.113, 0.148, 0.244);
      ell(p.gold, s * 0.496, 0.122, z + 0.056, 0.209, 0.119, 0.265);
      m.part(0);
    }
    ell(p.red, s * 0.689, 1.642, -0.052, 0.204, 0.318, 0.153, 0, 0, -s * 0.589);
    ell(p.gold, s * 0.392, 1.403, 0.739, 0.288, 0.281, 0.131);
    ell(p.white, s * 0.391, 1.39, 0.811, 0.238, 0.227, 0.092);
    ell(festival ? p.gold : p.ink, s * 0.369, 1.395, 0.899, 0.156, 0.156, 0.072);
    ell(p.ink, s * 0.356, 1.394, 0.957, 0.074, 0.087, 0.024);
    ell(p.white, s * 0.32, 1.441, 0.979, 0.037, 0.04, 0.013);
    for (let j = 0; j < 4; j++)
      ell(
        p.paper,
        s * (0.198 + j * 0.15),
        1.635 + 0.049 * j,
        0.785 - j * 0.043,
        0.138,
        0.097,
        0.095,
        0,
        0,
        s * 0.441,
      );
    ell(p.brick, s * 0.106, 1.183, 0.902, 0.143, 0.087, 0.131);
    if (festival) {
      flame(s * 0.956, 0.306, 0.054, 0.404);
      for (let j = 0; j < 5; j++)
        gem(s * (0.964 + 0.139 * sin(j * 2)), 1.073 + j * 0.172, 0.163 * cos(j), 0.086, p.gold);
    }
  }
  loop(p.ochre, 0, 1.765, 0.558, 0.188, 0.188, 0.044, true);
  ell(p.ice, 0, 1.765, 0.562, 0.174, 0.174, 0.068);
  ell(p.white, -0.053, 1.813, 0.623, 0.049, 0.063, 0.017);
  return m;
}

export const kanagawa = {
  'kanagawa-pichirasu': () => shoal(false),
  'kanagawa-iwashigun': () => shoal(true),
  'kanagawa-himitsubakon': () => puzzleBox(false),
  'kanagawa-karakuri-jo': () => puzzleBox(true),
  'kanagawa-piihyoro': () => kite(false),
  'kanagawa-kazakiri-tonbi': () => kite(true),
  'kanagawa-midboss-kurotamagon': egg,
  'kanagawa-boss-yokohama-shishi-oh': () => lion(false),
  'kanagawa-boss-yokohama-shishi-oh.p0': () => lion(true),
};
