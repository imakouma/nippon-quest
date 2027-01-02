import { NQ as p } from '../palette';
import { blossom, sides } from './aomoriParts';
import { type Model } from './geometry';
import { shape } from './heroShape';
import { captain } from './westBosses/leaders';
import { gem, loop, tassel, tile } from './westBosses/parts';
import { easternTravelers } from './eastTravelers';

function banner(m: Model, cloth: string, emblem: string) {
  m.rod(p.bark, [0.42, 0.4, -0.31], [0.42, 2.09, -0.31], 0.023);
  m.rod(p.ochre, [0.4, 2.07, -0.31], [0.908, 2.07, -0.31], 0.021);
  for (let i = 0; i < 6; i++) {
    const x = 0.466 + i * 0.072;
    const z = -0.31 + 0.039 * Math.sin(i * 1.13);
    tile(m, cloth, x, 1.647, z, 0.042, 0.409, 0.024, 0.28);
    if (emblem === p.ink) tile(m, p.ink, x, 1.759, z, 0.042, 0.06, 0.028);
  }
  if (emblem === p.red) m.ell(p.red, 0.65, 1.78, -0.31, 0.128, 0.128, 0.081);
}

function horns(m: Model) {
  for (const s of sides) {
    shape(
      m,
      p.gold,
      [
        [s * 0.09, 1.779, 0.394, 0.055],
        [s * 0.306, 1.878, 0.392, 0.085],
        [s * 0.426, 2.064, 0.339, 0.056],
        [s * 0.47, 2.262, 0.249, 0.004],
      ],
      true,
      10,
    );
    m.ell(p.cream, s * 0.299, 1.924, 0.454, 0.022, 0.087, 0.014, 0, 0, -s * 0.68);
  }
}

function fan(m: Model, color: string) {
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.225;
    m.rod(
      color,
      [0, 1.754, 0.377],
      [0.49 * Math.sin(a), 1.754 + 0.395 * Math.cos(a), 0.356],
      0.015,
      0.064,
      8,
    );
    m.rod(
      p.ochre,
      [0, 1.754, 0.402],
      [0.458 * Math.sin(a), 1.754 + 0.371 * Math.cos(a), 0.411],
      0.011,
      0.006,
    );
  }
  gem(m, 0, 1.968, 0.427, 0.086, p.gold);
}

function commandFan(m: Model, color: string) {
  m.part(14);
  m.rod(p.bark, [-0.464, 0.473, 0.193], [-0.68, 1.328, 0.312], 0.031);
  for (const s of sides) {
    const x = -0.66 + s * 0.126;
    m.ell(p.gold, x, 1.302, 0.312, 0.16, 0.25, 0.051, 0, 0, -s * 0.314 + 0.19);
    m.ell(color, x, 1.302, 0.314, 0.14, 0.224, 0.06, 0, 0, -s * 0.314 + 0.19);
  }
  gem(m, -0.654, 1.309, 0.383, 0.073, p.gold);
  tassel(m, -0.456, 0.478, 0.19);
  m.part(0);
}

function masamune() {
  const m = captain(p.slate, p.night, p.gold, 'plain');
  shape(
    m,
    p.gold,
    [
      [-0.676, 2.193, 0.286, 0.004],
      [-0.508, 1.979, 0.339, 0.044],
      [-0.309, 1.871, 0.387, 0.081],
      [-0.017, 1.849, 0.398, 0.102],
      [0.274, 1.939, 0.388, 0.08],
      [0.479, 2.086, 0.319, 0.043],
      [0.581, 2.269, 0.253, 0.003],
    ],
    true,
  );
  m.ell(p.ink, -0.133, 1.538, 0.323, 0.105, 0.093, 0.037, 0, -0.35);
  m.rod(p.ink, [-0.257, 1.467, 0.239], [0.073, 1.674, 0.339], 0.017);
  for (const s of sides) {
    m.ell(p.violet, s * 0.26, 1.057, -0.225, 0.266, 0.604, 0.079, -0.35, 0, s * 0.21);
    tassel(m, s * 0.496, 0.894, 0.229, p.lavender);
  }
  return m;
}

function yukimura() {
  const m = captain(p.red, p.brick, p.gold, 'plain');
  for (const s of sides) {
    shape(
      m,
      p.brown,
      [
        [s * 0.222, 1.752, 0.27, 0.057],
        [s * 0.438, 1.948, 0.215, 0.061],
        [s * 0.545, 2.14, 0.106, 0.044],
        [s * 0.527, 2.373, 0.04, 0.01],
      ],
      true,
      10,
    );
    for (let j = 0; j < 2; j++) {
      m.rod(
        p.tan,
        [s * (0.41 + j * 0.11), 1.93 + j * 0.205, 0.2 - j * 0.09],
        [s * (0.639 + j * 0.09), 2.027 + j * 0.224, 0.19 - j * 0.08],
        0.047,
        0.007,
      );
      m.rod(
        p.tan,
        [s * (0.42 + j * 0.11), 1.925 + j * 0.198, 0.182 - j * 0.063],
        [s * (0.36 + j * 0.029), 2.1 + j * 0.183, 0.191],
        0.042,
        0.004,
      );
    }
    for (let j = -1; j <= 1; j++) loop(m, p.gold, j * 0.131, 1.862 + s * 0.062, 0.372, 0.046, 0.021);
  }
  m.rod(p.night, [0.558, 0.044, 0.129], [0.558, 1.95, 0.129], 0.026);
  for (const s of sides)
    m.rod(p.silver, [0.558, 1.825, 0.129], [0.558 + s * 0.179, 1.876, 0.129], 0.053, 0.005, 5);
  m.rod(p.cloud, [0.558, 1.859, 0.129], [0.558, 2.291, 0.129], 0.062, 0.002, 5);
  tassel(m, 0.559, 1.761, 0.128);
  return m;
}

function kenshin() {
  const m = captain(p.violet, p.indigo, p.gold, 'hood');
  m.ell(p.white, 0, 1.576, -0.128, 0.406, 0.407, 0.359);
  for (const s of sides) {
    m.ell(p.paper, s * 0.338, 1.455, 0.048, 0.097, 0.32, 0.22, 0, 0, s * 0.09);
    m.ell(p.white, s * 0.123, 1.807, 0.124, 0.272, 0.137, 0.229, 0, 0, -s * 0.186);
    m.ell(p.cloud, s * 0.118, 1.258, 0.163, 0.263, 0.079, 0.176, 0, 0, s * 0.19);
  }
  for (let j = 0; j < 2; j++)
    shape(
      m,
      j ? p.white : p.cloud,
      [
        [0, 1.44, -0.204, 0.093, 0.042],
        [-0.425, 1.268, -0.383, 0.112, 0.062],
        [-0.693, 1.395 + j * 0.156, -0.468, 0.089, 0.047],
        [-0.984, 1.331 + j * 0.33, -0.465, 0.018, 0.023],
      ],
      true,
    );
  banner(m, p.navy, p.red);
  return m;
}

function furHelmet() {
  const m = captain(p.night, p.slate, p.red, 'plain');
  for (let j = 0; j < 17; j++) {
    const angle = 0.752 + j * 0.298;
    m.ell(
      j % 2 ? p.paper : p.white,
      0.451 * Math.sin(angle),
      1.543,
      0.398 * Math.cos(angle),
      0.113,
      0.355 + 0.05 * Math.sin(j * 2),
      0.109,
      -0.37,
      angle,
    );
  }
  horns(m);
  for (const s of sides) {
    m.ell(p.hairBlack, s * 0.067, 1.461, 0.322, 0.088, 0.029, 0.025, 0, 0, -s * 0.24);
    for (const d of sides)
      m.ell(p.gold, s * 0.077, 1.893 + d * 0.061, 0.396, 0.078, 0.052, 0.042, 0, 0, 0.34, 4);
  }
  m.ell(p.hairBlack, 0, 1.303, 0.252, 0.11, 0.098, 0.06);
  commandFan(m, p.brick);
  return m;
}

function archer() {
  const m = captain(p.leaf, p.forest, p.gold, 'plain');
  fan(m, p.red);
  shape(
    m,
    p.brown,
    [
      [0.349, 0.114, 0.228, 0.012],
      [0.567, 0.467, 0.212, 0.031],
      [0.64, 0.92, 0.214, 0.038],
      [0.623, 1.351, 0.225, 0.031],
      [0.389, 1.919, 0.243, 0.012],
    ],
    true,
    10,
  );
  m.rod(p.paper, [0.349, 0.114, 0.228], [0.389, 1.919, 0.243], 0.007);
  m.rod(p.gold, [0.572, 0.503, 0.214], [0.613, 0.768, 0.215], 0.04);
  for (let j = 0; j < 3; j++) {
    m.rod(p.tan, [-0.145, 0.54, -0.29], [-0.55 - j * 0.083, 1.681, -0.297], 0.018);
    m.ell(p.ice, -0.55 - j * 0.083, 1.681, -0.297, 0.039, 0.126, 0.028, 0, 0, 0.365);
  }
  return m;
}

export function easternLeader(id: string) {
  switch (id) {
    case 'iwate-lastboss-minamoto-yoshitsune': {
      const m = captain(p.teal, p.navy, p.aqua, 'plain');
      horns(m);
      gem(m, 0, 1.902, 0.373, 0.119);
      for (const s of sides) tassel(m, s * 0.383, 1.409, 0.256, p.red);
      return m;
    }
    case 'miyagi-lastboss-date-masamune':
      return masamune();
    case 'akita-lastboss-satake-yoshinobu': {
      const m = captain(p.blue, p.navy, p.ice, 'plain');
      fan(m, p.paper);
      for (const s of sides) tassel(m, s * 0.48, 0.828, 0.184, p.sky);
      return m;
    }
    case 'fukushima-lastboss-gamo-ujisato': {
      const m = captain(p.brown, p.bark, p.tan, 'plain');
      for (const s of sides)
        shape(m, p.night, [
          [s * 0.087, 1.757, 0, 0.287, 0.355],
          [s * 0.095, 2.036, -0.043, 0.175, 0.212],
          [s * 0.174, 2.413, -0.129, 0.091, 0.103],
          [s * 0.228, 2.566, -0.173, 0.006],
        ]);
      gem(m, 0, 1.802, 0.374, 0.067, p.gold);
      return m;
    }
    case 'ibaraki-lastboss-tokugawa-nariaki': {
      const m = captain(p.violet, p.indigo, p.gold, 'sun');
      for (const s of sides) {
        m.ell(p.indigo, s * 0.254, 0.72, -0.339, 0.377, 0.619, 0.113, 0.217, 0, s * 0.286);
        m.rod(p.bark, [0, 1.784, 0.338], [s * 0.517, 2.173, 0.27], 0.032, 0.016);
        for (let j = 0; j < 3; j++)
          blossom(m, s * (0.251 + j * 0.132), 1.972 + 0.095 * j, 0.331, 0.092, s > 0 ? p.white : p.red);
      }
      commandFan(m, p.indigo);
      return m;
    }
    case 'tochigi-lastboss-nasu-no-yoichi':
      return archer();
    case 'gunma-lastboss-nitta-yoshisada': {
      const m = captain(p.gray, p.night, p.silver, 'plain');
      horns(m);
      tile(m, p.paper, 0, 1.929, 0.373, 0.148, 0.129, 0.033);
      tile(m, p.ink, 0, 1.929, 0.387, 0.149, 0.044, 0.029);
      banner(m, p.white, p.ink);
      return m;
    }
    case 'kanagawa-lastboss-minamoto-yoritomo': {
      const m = captain(p.paper, p.night, p.red, 'plain');
      horns(m);
      for (const s of sides)
        for (let j = 0; j < 3; j++)
          m.ell(
            p.gold,
            s * (0.054 + j * 0.04),
            1.827 + j * 0.073,
            0.398,
            0.049,
            0.113,
            0.041,
            0,
            0,
            -s * 0.69,
          );
      blossom(m, 0, 2.054, 0.383, 0.103, p.gold);
      banner(m, p.paper, p.paper);
      return m;
    }
    case 'niigata-lastboss-uesugi-kenshin':
      return kenshin();
    case 'yamanashi-lastboss-takeda-shingen':
      return furHelmet();
    case 'nagano-lastboss-sanada-yukimura':
      return yukimura();
    case 'shizuoka-lastboss-tokugawa-ieyasu': {
      const m = captain(p.night, p.slate, p.ochre, 'plain');
      tile(m, p.gold, 0, 1.979, 0.361, 0.059, 0.267, 0.039);
      for (const s of sides) {
        m.rod(p.gold, [0, 1.843, 0.363], [s * 0.183, 2.013, 0.36], 0.052, 0.019);
        m.ell(p.hairBlack, s * 0.074, 1.461, 0.314, 0.097, 0.032, 0.029, 0, 0, -s * 0.201);
        m.ell(p.forest, s * 0.25, 0.749, -0.327, 0.289, 0.572, 0.104, 0.154, 0, s * 0.25);
      }
      m.ell(p.hairBlack, 0, 1.312, 0.25, 0.084, 0.09, 0.054);
      return m;
    }
    default:
      return easternTravelers(id);
  }
}
