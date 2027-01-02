import { sculpt, p, sides, sin, cos, tau, sprout } from '../centralParts/parts';
import { face } from '../aomoriParts';
import { shape } from '../heroShape';
import { steam } from './parts';

function tea(keeper: boolean) {
  const { m, head, ell, rod, feet, band, loop } = sculpt();
  feet(p.forest, 0.282);
  head(p.leaf, 0, 0.783, 0, 0.607, 0.626, 0.599, keeper, 0.117, 0.949);
  ell(p.sprout, 0, 0.49, 0.36, 0.419, 0.252, 0.227);
  for (const s of sides) {
    sprout(m, 0, 1.286, 0, s * (keeper ? 1.519 : 1.15));
    m.part(13);
    ell(p.leaf, s * 0.553, 0.623, 0.018, 0.155, 0.263, 0.164, 0, 0, s * 0.283);
    m.part(0);
    if (keeper) {
      ell(p.forest, s * 0.361, 0.762, -0.421, 0.34, 0.597, 0.191, 0.344, -0.294 * s, s * 0.257);
      rod(p.lime, [0, 1.116, -0.426], [s * 0.466, 0.426, -0.703], 0.031, 0.014);
    }
  }
  ell(p.green, 0, 1.534, 0, 0.079, 0.363, 0.092);
  m.part(14);
  if (keeper) {
    rod(p.green, [0.788, 0.081, 0.169], [0.788, 1.779, 0.169], 0.046);
    sprout(m, 0.788, 1.386, 0.169, -0.541);
    for (let i = 0; i < 3; i++) band(p.lime, 0.48 + i * 0.442, 0.059, 0.049, 0.058, 0.788, 0.169);
  } else {
    band(p.tan, 0.472, 0.199, 0.328, 0.263, 0.667, 0.287);
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12;
      rod(
        p.sand,
        [0.667 + 0.2 * sin(a), 0.306, 0.287 + 0.2 * cos(a)],
        [0.667 + 0.26 * sin(a), 0.64, 0.287 + 0.26 * cos(a)],
        0.023,
      );
    }
    loop(p.brown, 0.667, 0.64, 0.287, 0.257, 0.257, 0.029);
    loop(p.tan, 0.667, 0.66, 0.287, 0.239, 0.25, 0.029, true);
    sprout(m, 0.675, 0.497, 0.306, 0.501);
  }
  m.part(0);
  return m;
}
function eel(rising: boolean) {
  const { m, head, ell, rod, surf } = sculpt();
  const h = rising ? 1.758 : 1.401;
  const body = Array.from({ length: 19 }, (_, j) => {
    const t = j / 18;
    return {
      x: 0.423 * cos(5.051 * t) - 0.095 * t,
      y: 0.177 + (h - 0.224) * t,
      z: -0.539 + 0.677 * t,
      r: 0.054 + 0.228 * Math.sqrt(t),
    };
  });
  shape(
    m,
    p.navy,
    body.map(({ x, y, z, r }) => [x, y, z, r]),
    true,
  );
  for (let j = 1; j < 18; j++) {
    const { x, y, z, r } = body[j]!;
    ell(p.cloud, x, y, z + r - 0.009, 0.097, 0.087, 0.044, 0, 0, -0.457);
    if (rising) rod(p.azure, [x, y, z - r * 0.56], [x - 0.046, y + 0.143, z - r - 0.213], 0.091, 0.009, 6);
    else ell(p.teal, x, y, z - r, 0.098, 0.1, 0.083);
  }
  head(p.navy, 0, h, 0.123, 0.489, 0.353, 0.464, rising, 0.019, 0.867);
  ell(p.cloud, 0, h - 0.232, 0.344, 0.296, 0.102, 0.154);
  for (const s of sides) {
    if (rising) {
      shape(
        m,
        p.ice,
        [
          [s * 0.1, h - 0.144, 0.556, 0.032],
          [s * 0.501, h - 0.039, 0.515, 0.024],
          [s * 0.766, h - 0.191, 0.323, 0.014],
          [s * 0.886, h - 0.126, 0.188, 0.002],
        ],
        true,
      );
      for (let j = 0; j < 3; j++)
        ell(
          p.sky,
          s * (0.511 + j * 0.052),
          h - 0.127 + j * 0.118,
          -0.083 - j * 0.077,
          0.336,
          0.077,
          0.115,
          0,
          0,
          0.343 * s,
        );
      rod(p.blue, [0.176 * s, h + 0.239, 0.116], [0.286 * s, h + 0.575, -0.154], 0.075, 0.002);
    } else ell(p.teal, s * 0.486, h - 0.032, 0, 0.153, 0.21, 0.119, 0, 0, -0.325 * s);
    ell(p.teal, 0.493, 0.18 + s * 0.086, -0.576, 0.194, 0.065, 0.076, 0, 0, s * 0.475);
  }
  if (rising) surf(0.93);
  else ell(p.teal, 0, h + 0.342, -0.07, 0.171, 0.11, 0.121);
  return m;
}
function kite(swift: boolean) {
  const { m, block, rod, ell } = sculpt();
  const y = swift ? 1.144 : 1.013;
  const rim = swift ? 0.623 : 0.681;
  const edge = swift ? rim * Math.SQRT2 : rim;
  const start = m.vertices.length;
  block(p.red, 0, y, 0, rim, rim, 0.172, 0.24);
  block(p.white, 0, y, 0.111, rim - 0.084, rim - 0.084, 0.106, 0.181);
  for (const s of sides) {
    rod(p.tan, [-rim, y + s * rim, -0.18], [rim, y - s * rim, -0.18], 0.033);
    rod(
      swift ? p.gold : p.navy,
      [rim * 0.348 * s, y + rim - 0.09, 0.202],
      [s * (rim - 0.09), y + rim * 0.348, 0.202],
      0.073,
    );
  }
  if (swift) {
    const v = m.vertices;
    for (let i = start; i < v.length; i += 9)
      for (const k of [i, i + 3]) {
        const x = v[k]!,
          pivot = k === i ? y : 0,
          h = v[k + 1]! - pivot;
        v[k] = (x - h) * Math.SQRT1_2;
        v[k + 1] = pivot + (x + h) * Math.SQRT1_2;
      }
  } else {
    shape(
      m,
      p.brown,
      [
        [-0.667, y + 0.591, 0, 0.026],
        [-0.361, y + 0.749, 0, 0.048],
        [0, y + 0.789, 0, 0.052],
        [0.361, y + 0.749, 0, 0.048],
        [0.667, y + 0.591, 0, 0.026],
      ],
      true,
    );
  }
  face(m, () => 0.217, y, 0.212, 0.948, swift ? 'stern' : 'smile');
  m.part(5);
  for (const s of sides) {
    for (let i = 0; i < (swift ? 3 : 2); i++)
      ell(
        i % 2 ? p.mint : p.aqua,
        s * (edge + 0.076 - i * 0.034),
        y + 0.14 - i * 0.143,
        -0.01 * i,
        swift ? 0.361 : 0.224,
        0.119,
        0.124,
        0,
        0,
        -s * (0.316 + i * 0.122),
      );
  }
  m.part(15);
  for (const j of swift ? [-1, 0, 1] : [-1, 1]) {
    const x = j * (swift ? 0.084 : 0.444),
      h = y - edge + Math.abs(j) * 0.112;
    shape(
      m,
      j ? p.red : p.gold,
      [
        [x, h, 0, 0.049],
        [x + 0.116, h - 0.21, 0.025, 0.056],
        [x + 0.178 + j * 0.063, h - 0.384, -0.044, 0.061],
        [x + 0.108 + j * 0.169, h - 0.521, 0, 0.023],
      ],
      true,
      8,
    );
  }
  m.part(0);
  return m;
}
function wasabi(strong: boolean) {
  const { m, head, ell, feet, band, rod } = sculpt();
  feet(p.green);
  head(p.lime, 0, 0.713, 0, 0.554, 0.578, 0.478, strong, 0.019, 0.928, 0.696);
  for (let j = 0; j < 4; j++) {
    const y = 0.343 + j * 0.294;
    if (j !== 1) band(j % 2 ? p.green : p.leaf, y, j === 3 ? 0.487 : 0.528, 0.077, j === 3 ? 0.427 : 0.538);
  }
  for (const s of sides) {
    if (strong) steam(m, s * 0.679, 0.534, -0.084, 1.194, p.mint);
    for (let j = 1; j < 4; j++)
      ell(
        j % 2 ? p.green : p.leaf,
        0.245 * s,
        0.412 + j * 0.173,
        -0.414,
        0.158,
        0.063,
        0.049,
        0,
        0,
        0.18 * s,
      );
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * (strong ? 0.317 : 0.195);
    rod(p.green, [j * 0.159, 1.089, 0], [x, 1.593, 0], 0.061);
    ell(p.leaf, x, 1.494, 0, 0.121, strong ? 0.361 : 0.26, 0.092, 0, 0, -0.681 * j);
    if (strong) steam(m, x, 1.491, 0, 0.89, p.green);
  }
  return m;
}
function lava() {
  const { m, head, ell, rod, crown, surf, band, talon } = sculpt();
  surf(1.046);
  head(p.slate, 0, 0.754, 0, 0.785, 0.558, 0.492, true, 0.023, 1.081, 0.681);
  band(p.night, 0.438, 0.632, 0.161);
  crown(1.303, 1.219);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (0.928 - j * 0.058),
        z = (j - 1) * 0.301;
      m.part(z > 0 ? 12 : 11);
      rod(p.night, [0.583 * s, 0.574, z], [x, 0.55, z], 0.116, 0.092);
      rod(p.slate, [x, 0.55, z], [x * 1.099, 0.186, z + 0.038], 0.106, 0.04);
      ell(p.vermilion, x, 0.541, z, 0.119, 0.052, 0.107);
      m.part(0);
    }
    m.part(13);
    rod(p.night, [0.548 * s, 0.721, 0.194], [1.009 * s, 1.092, 0.24], 0.156, 0.131);
    rod(p.vermilion, [0.546 * s, 0.739, 0.331], [1.022 * s, 1.088, 0.372], 0.036);
    talon(s, 1.021, 1.123, 0.24, 1.401, p.slate);
    m.part(0);
    ell(p.vermilion, s * 0.51, 0.579, 0.435, 0.147, 0.039, 0.033, 0, 0, s * 0.183);
    for (let j = 0; j < 3; j++)
      ell(p.night, s * (0.16 + j * 0.148), 1.18 - j * 0.095, -0.287, 0.172, 0.161, 0.183, 0, 0, 0.2, 7);
  }
  return m;
}
function fuji(red: boolean) {
  const { m, head, ell, rod, crown, block, band } = sculpt();
  const mountain = red ? p.brick : p.navy;
  band(mountain, 0.665, 0.926, 1.078, 0.538);
  head(mountain, 0, 0.961, 0.335, 0.576, 0.391, 0.51, true, 0.018, 1.037);
  band(p.white, 1.549, 0.581, 0.632, 0.198);
  for (let j = 0; j < 14; j++) {
    const a = (tau * j) / 14;
    ell(p.white, 0.491 * sin(a), 1.298, 0.481 * cos(a), 0.126, 0.116 + (j % 3) * 0.05, 0.117);
    ell(j % 2 ? p.leaf : p.green, 0.825 * sin(a), 0.141, 0.823 * cos(a), 0.21, 0.14, 0.18);
    if (red && j % 2 && cos(a) < 0.85)
      rod(
        p.gold,
        [0.69 * sin(a), 0.614, 0.692 * cos(a)],
        [1.108 * sin(a), 1.268, 1.101 * cos(a)],
        0.074,
        0.002,
      );
  }
  for (const s of sides) {
    m.part(13);
    block(mountain, s * 0.744, 0.704, 0, 0.236, 0.361, 0.249, 0.589);
    m.part(14);
    block(p.slate, s * 0.886, 0.551, 0.304, 0.236, 0.224, 0.234);
    for (let j = 0; j < 3; j++) block(p.gray, s * (0.735 + 0.144 * j), 0.593, 0.529, 0.062, 0.104, 0.051);
    m.part(0);
  }
  crown(1.891, 0.94);
  return m;
}
export const shizuoka = {
  'shizuoka-chatsumin': () => tea(false),
  'shizuoka-chabashira': () => tea(true),
  'shizuoka-unanyoro': () => eel(false),
  'shizuoka-unagi-nobori': () => eel(true),
  'shizuoka-soradako': () => kite(false),
  'shizuoka-kazekiri-dako': () => kite(true),
  'shizuoka-wasabikko': () => wasabi(false),
  'shizuoka-tsuun-wasabi': () => wasabi(true),
  'shizuoka-midboss-yogan-gani': lava,
  'shizuoka-boss-fujimine-ou': () => fuji(false),
  'shizuoka-boss-fujimine-ou.p0': () => fuji(true),
};
