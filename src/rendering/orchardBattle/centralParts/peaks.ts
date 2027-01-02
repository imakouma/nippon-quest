import { sculpt, p, sides, sin, cos, tau } from './parts';
import { shape } from '../heroShape';

function tateyama(sunrise: boolean) {
  const { m, head, ell, rod, crown, block } = sculpt();
  for (const s of sides) {
    block(p.slate, 0.355 * s, 0.267, 0.05, 0.249, 0.267, 0.352, 0.45);
    const x = s * 0.74;
    rod(p.gray, [x, 0.36, 0], [x, 1.51, -0.13], 0.47, 0.09, 7);
    rod(p.paper, [x, 1.18, -0.09], [x, 1.71, -0.16], 0.226, 0.007, 7);
    for (let i = 0; i < 4; i++) {
      const a = 0.1 + i * 1.22;
      rod(
        i % 2 ? p.green : p.leaf,
        [x + 0.31 * sin(a), 0.48 + 0.11 * i, 0.21 * cos(a) + 0.13],
        [x + 0.31 * sin(a), 0.68 + 0.11 * i, 0.21 * cos(a) + 0.13],
        0.119,
        0.002,
        7,
      );
    }
  }
  head(p.gray, 0, 1.04, 0, 0.571, 0.663, 0.479, true, 0.03, 0.94, 0.72);
  for (const s of sides) rod(p.slate, [s * 0.134, 0.742, 0.408], [s * 0.031, 0.448, 0.367], 0.114, 0.032);
  rod(p.paper, [0, 1.397, 0], [0, 1.89, 0], 0.49, 0.113, 9);
  for (let i = 0; i < 3; i++) {
    const x = 0.742 + 0.047 * i;
    shape(m, i === 1 ? p.ice : p.sky, [
      [x, 0.206, 0.432, 0.029],
      [x - 0.04, 0.94, 0.35, 0.043],
      [x, 1.387, 0.098, 0.023],
    ]);
  }
  if (sunrise) {
    ell(p.orange, 0, 1.37, -0.38, 1.04, 0.988, 0.097);
    ell(p.gold, 0, 1.426, -0.32, 0.958, 0.891, 0.114);
    for (let i = -3; i <= 3; i++)
      rod(
        p.cream,
        [0.53 * sin(i * 0.4), 1.376 + 0.51 * cos(i * 0.4), -0.183],
        [1.11 * sin(i * 0.4), 1.376 + 1.11 * cos(i * 0.4), -0.236],
        0.048,
        0.005,
      );
  }
  crown(1.902);
  return m;
}
function pine(lit: boolean) {
  const { m, head, crown, ell, rod, band, gem } = sculpt();
  head(p.brown, 0, 0.472, 0, 0.611, 0.45, 0.514, true, -0.02, 0.95, 0.63);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    rod(
      p.brown,
      [0.319 * sin(a), 0.39, 0.31 * cos(a)],
      [0.964 * sin(a), 0.078, 0.562 * cos(a)],
      0.208,
      0.063,
    );
  }
  band(p.hairBrown, 1.219, 0.044, 1.51);
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      x = 0.611 * sin(a),
      z = 0.549 * cos(a);
    ell(i % 2 ? p.green : p.forest, x, 0.984, z, 0.444, 0.337, 0.434);
    ell(p.paper, x, 1.196, z, 0.371, 0.161, 0.362);
  }
  ell(p.green, 0, 1.209, 0, 0.775, 0.325, 0.725);
  ell(p.white, 0, 1.411, 0, 0.606, 0.155, 0.567);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      x = 1.04 * sin(a),
      z = 0.949 * cos(a);
    rod(lit ? p.yellow : p.sand, [0, 1.93, 0], [x, 1.073, z], lit ? 0.028 : 0.017);
    if (lit && !(i % 2)) gem(x, 1.076, z, 0.079, p.gold);
  }
  if (lit) for (const s of sides) ell(p.cream, 0.87 * s, 1.405, 0.022, 0.201, 0.08, 0.102, 0, 0, s * 0.48);
  crown(1.997, 0.94);
  return m;
}
function crab(boiling: boolean) {
  const { m, head, ell, rod, talon, surf, crown } = sculpt();
  surf(1.24);
  head(boiling ? p.red : p.vermilion, 0, 0.969, 0, 0.844, 0.428, 0.553, true, 0.068, 1.18, 0.72);
  ell(p.beige, 0, 0.673, 0.071, 0.679, 0.176, 0.478);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = 0.95 + 0.102 * i,
        z = 0.49 - 0.321 * i;
      m.part(z > 0 ? 12 : 11);
      rod(p.brick, [0.42 * s, 0.89, z * 0.61], [x * s, 0.704 + 0.026 * i, z], 0.119, 0.083);
      rod(p.vermilion, [x * s, 0.704 + 0.026 * i, z], [(x + 0.146) * s, 0.205, z], 0.087, 0.028);
      ell(p.apricot, x * s, 0.694 + 0.026 * i, z, 0.103, 0.103, 0.108);
      m.part(0);
    }
    m.part(13);
    rod(p.red, [0.601 * s, 0.935, 0.064], [1.011 * s, 1.292, 0.101], 0.137, 0.111);
    talon(s, 1.008, 1.324, 0.124, boiling ? 1.62 : 1.19, p.red);
    m.part(0);
    for (let j = 0; j < 3; j++)
      ell(
        boiling ? p.gold : p.apricot,
        s * (0.375 + j * 0.103),
        1.239 - j * 0.046,
        0.402,
        0.041,
        0.033,
        0.043,
      );
    if (boiling)
      for (let i = 0; i < 3; i++)
        ell(i === 1 ? p.ice : p.sky, s * (1.009 - 0.231 * i), 0.713 + 0.367 * i, 0.608, 0.081, 0.083, 0.082);
  }
  crown(1.421, 1.11);
  return m;
}
function gassho(winter: boolean) {
  const { m, block, head, rod, crown, ell } = sculpt();
  for (const s of sides) {
    block(p.slate, s * 0.472, 0.216, 0.01, 0.345, 0.215, 0.488);
    block(p.brown, s * 0.915, 0.571, 0, 0.253, 0.225, 0.297);
  }
  head(p.tan, 0, 0.761, 0, 0.877, 0.469, 0.53, true, 0.128, 1.21, 0.185);
  for (let k = -3; k <= 3; k++) block(k % 2 ? p.bark : p.brown, k * 0.153, 0.497, 0.528, 0.044, 0.148, 0.024);
  for (const s of sides) {
    block(p.bark, 0, 0.624, s * 0.524, 0.872, 0.033, 0.023);
    for (let j = 0; j < 5; j++) {
      const width = 0.826 - j * 0.156;
      block(p.brown, 0, 1.119 + j * 0.171, 0, width, 0.103, 0.509);
      ell(p.sand, s * width, 1.123 + j * 0.171, 0, 0.154, 0.148, 0.683, 0, 0, s * 0.45);
    }
    for (let k = 0; k < 8; k++)
      rod(
        winter ? p.paper : p.tan,
        [s * 0.072, 2.029, k * 0.159 - 0.568],
        [s * 1.023, 0.978, k * 0.159 - 0.568],
        0.104,
        0.128,
      );
    if (winter) {
      // Snow overhang and uneven icicles leave the lit gable windows clear.
      ell(p.paper, s * 1.06, 1.018, 0, 0.17, 0.13, 0.73);
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 0.28;
        rod(p.ice, [s * 1.14, 1.01, z], [s * 1.16, 0.74 - 0.064 * (i % 3), z], 0.086, 0.003);
      }
    }
    block(p.bark, s * 0.288, 1.298, 0.551, 0.168, 0.152, 0.042);
    block(winter ? p.gold : p.beige, s * 0.288, 1.298, 0.59, 0.14, 0.118, 0.018);
    block(p.brown, s * 0.288, 1.298, 0.611, 0.015, 0.126, 0.014);
  }
  rod(p.hairBrown, [0, 2.05, -0.672], [0, 2.05, 0.672], 0.099);
  crown(2.18, 0.976);
  return m;
}
export const alpineKings = {
  'toyama-boss-tateyama-ou': tateyama,
  'ishikawa-boss-yukitsuri-oomatsu': pine,
  'fukui-boss-echizen-gani-ou': crab,
  'gifu-boss-gassho-daiou': gassho,
};
