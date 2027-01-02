import { sculpt, p, sides, tau, sin, cos, sprout, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';
import { chopsticks, crystal, steam, wing } from './parts';

function monkeys(chief: boolean) {
  const { m, head, ell, block, band, surf, rod } = sculpt();
  const y = chief ? 1.239 : 0.917;
  surf(0.893);
  ell(p.sky, 0, 0.312, 0, 0.884, 0.193, 0.659);
  ell(p.gray, 0, 0.614, -0.07, chief ? 0.714 : 0.439, 0.457, 0.417);
  ell(p.slate, 0, y, 0, 0.576, 0.513, 0.511);
  head(chief ? p.red : p.blush, 0, y, 0.232, 0.481, 0.396, 0.391, chief, 0.008, 0.955);
  for (const s of sides) {
    ell(p.slate, s * 0.542, y, 0, 0.176, 0.189, 0.148);
    ell(p.blush, s * 0.584, y, 0.102, 0.118, 0.132, 0.086);
    steam(m, 0.681 * s, 0.28, -0.217, chief ? 1.619 : 0.919);
    if (chief) {
      ell(p.gray, s * 0.212, 0.681 + s * 0.064, 0.353, 0.454, 0.147, 0.177, 0, 0, 0.128 * s);
      ell(p.blush, -0.124 * s, 0.68 + s * 0.09, 0.46, 0.173, 0.125, 0.136);
      rod(p.night, [s * 0.03, 1.11, 0.628], [s * 0.141, 1.034, 0.621], 0.036, 0.021);
    } else ell(p.blush, 0.431 * s, 0.437, 0.294, 0.126, 0.104, 0.131);
  }
  if (chief) {
    band(p.paper, 1.578, 0.536, 0.138);
    band(p.azure, 1.583, 0.548, 0.044);
    for (const s of sides) ell(p.white, 0.143 * s, 1.585, -0.567, 0.237, 0.076, 0.08, 0, 0, 0.438 * s);
  } else {
    block(p.white, 0, 1.429, 0, 0.319, 0.113, 0.23, 0.56);
    block(p.sky, 0, 1.431, 0, 0.321, 0.022, 0.234);
  }
  return m;
}
function lettuce(samurai: boolean) {
  const { m, head, ell, feet, rod, band } = sculpt();
  feet(p.forest, 0.307, 0.946);
  head(p.lime, 0, 0.853, 0, 0.636, 0.647, 0.619, samurai, 0, 0.996);
  for (let j = 0; j < 10; j++) {
    const a = ((j + 0.5) * tau) / 10;
    ell(
      j % 2 ? p.green : p.leaf,
      0.521 * sin(a),
      0.542 - 0.211 * cos(a),
      0.484 * cos(a),
      0.241,
      0.318,
      0.218,
      0.38 * cos(a),
      0,
      -0.396 * sin(a),
    );
    if (cos(a) < 0.6)
      ell(p.leaf, 0.49 * sin(a), 0.971, 0.442 * cos(a), 0.225, 0.329, 0.207, 0, 0, sin(a) * 0.312);
  }
  if (samurai) {
    band(p.forest, 1.477, 0.082, 0.273);
    ell(p.green, 0, 1.601, -0.082, 0.243, 0.134, 0.272);
    band(p.gold, 1.524, 0.127, 0.049);
    m.part(13);
    for (const s of sides) {
      shape(
        m,
        p.green,
        [
          [s * 0.449, 0.677, 0, 0.164],
          [s * 0.674, 0.923, 0, 0.244],
          [s * 0.989, 1.226, 0, 0.013],
        ],
        true,
      );
      rod(p.lime, [s * 0.539, 0.72, 0.143], [s * 0.926, 1.164, 0.041], 0.03, 0.01);
    }
    m.part(14);
    rod(p.brown, [0.598, 0.246, 0.361], [0.824, 0.841, 0.479], 0.041);
    for (let j = -2; j <= 2; j++)
      ell(
        j % 2 ? p.lime : p.leaf,
        0.829 + j * 0.086,
        0.797 - 0.019 * j * j,
        0.49 - 0.01 * j,
        0.113,
        0.227,
        0.042,
        0,
        0,
        -0.432 * j,
      );
    m.part(0);
  } else {
    sprout(m, 0, 1.394, 0, 0.727);
    ell(p.leaf, -0.125, 1.414, 0, 0.171, 0.206, 0.138, 0, 0, 0.735);
  }
  return m;
}

function soba(heaped: boolean) {
  const { m, head, band, block, ell, rod, feet, loop } = sculpt();
  feet(p.navy, 0.251);
  head(heaped ? p.azure : p.blue, 0, 0.608, 0, 0.617, 0.483, 0.601, heaped, -0.014, 0.943, 0.621);
  band(p.paper, 0.284, 0.579, 0.117, 0.633);
  band(p.white, 0.937, 0.669, 0.141);
  for (let j = 0; j < 18; j++) {
    const a = (j * tau) / 18;
    rod(p.navy, [0.67 * sin(a), 0.914, 0.67 * cos(a)], [0.67 * sin(a), 0.977, 0.67 * cos(a)], 0.024);
    if (cos(a) < 0.64) ell(p.ice, 0.593 * sin(a), 0.606, 0.593 * cos(a), 0.051, 0.092, 0.049);
  }
  band(p.sand, 1.058, 0.685, 0.12, 0.811);
  loop(p.tan, 0, 1.136, 0, 0.811, 0.811, 0.036);
  for (const s of sides) {
    for (let j = -3; j <= 3; j++) {
      const half = Math.sqrt(0.612 - j * j * 0.032);
      rod(p.beige, [j * 0.179, 1.122, s * half], [j * 0.179, 1.122, 0], 0.026);
      rod(p.beige, [s * half, 1.127, j * 0.179], [0, 1.127, j * 0.179], 0.024);
    }
  }
  for (let level = 0; level < (heaped ? 3 : 1); level++) {
    for (let j = 0; j < 3 - level; j++) {
      const x = (j - 1 + level / 2) * 0.423,
        y = 1.139 + level * 0.186;
      for (let k = -2; k <= 2; k++) {
        const u = x + 0.076 * k;
        shape(
          m,
          k % 2 ? p.tan : p.sand,
          [
            [u, y, 0.331, 0.039],
            [u, y + 0.193, 0.291, 0.044],
            [u, y + 0.284, 0.019, 0.044],
            [u, y + 0.221, -0.273, 0.044],
            [u, y, -0.366, 0.036],
          ],
          true,
          8,
        );
      }
      if (!heaped) block(p.night, x, y + 0.181, 0, 0.073, 0.102, 0.306);
    }
  }
  if (heaped) {
    blossom(m, -0.449, 1.414, 0.314, 0.128, p.paper);
    chopsticks(m, 0.533, 1.79, 0.13, p.sand);
  }
  return m;
}
function smelt(armored: boolean) {
  const { m, head, block, ell, gem } = sculpt();
  const y = armored ? 1.163 : 0.965;
  head(p.silver, 0, y, 0, 0.588, armored ? 0.732 : 0.566, 0.503, armored, 0, 1.029);
  ell(p.navy, 0, y + (armored ? 0.438 : 0.361), -0.012, 0.583, 0.376, 0.486);
  for (const s of sides) {
    m.part(11);
    ell(p.sky, 0.217 * s, 0.221, 0, 0.172, 0.326, 0.139, 0, 0, 0.834 * s);
    m.part(5);
    ell(p.azure, 0.554 * s, y - 0.104, -0.073, 0.19, 0.093, 0.135, 0, 0, -0.33 * s);
    m.part(0);
    gem(0.667 * s, y + 0.229, 0, 0.078, p.ice);
    if (armored) {
      m.part(5);
      crystal(m, [0.412 * s, 0.839, 0], [0.783 * s, 0.388, 0.145], 0.187, p.sky, p.ice);
      m.part(0);
      crystal(m, [0.221 * s, 1.584, 0], [0.354 * s, 1.982, -0.229], 0.114, p.blue, p.ice);
      m.part(5);
      ell(p.blue, 0.481 * s, 0.919, -0.207, 0.186, 0.311, 0.207);
      m.part(0);
    }
  }
  if (armored) {
    block(p.azure, 0, 0.556, 0, 0.548, 0.147, 0.477, 0.758);
    gem(0, 0.633, 0.457, 0.156, p.ice);
  } else block(p.ice, 0, 0.045, 0, 0.563, 0.047, 0.27, 0.531);
  return m;
}
function castle() {
  const { m, block, rod, crown, ell } = sculpt();
  block(p.gray, 0, 0.388, 0, 0.742, 0.219, 0.417);
  for (const s of sides) {
    block(p.silver, s * 0.437, 0.233, 0, 0.308, 0.216, 0.432);
    for (let j = 0; j < 3; j++)
      block(p.gray, s * (0.257 + j * 0.174), 0.169 + (j % 2) * 0.107, 0.432, 0.069, 0.038, 0.015);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.696 + i * 0.429,
      w = 0.639 - 0.091 * i;
    block(p.night, 0, y, 0, w, 0.213, 0.409);
    block(p.paper, 0, y + 0.135, 0, w + 0.01, 0.05, 0.417);
    block(p.slate, 0, y + 0.234, 0, w + 0.138, 0.067, 0.522);
    for (const s of sides) {
      for (const f of sides)
        rod(
          i === 2 ? p.gold : p.slate,
          [s * w, y + 0.211, f * 0.453],
          [s * (w + 0.213), y + 0.425, f * 0.511],
          0.088,
          0.016,
        );
      for (let j = 0; j < 3; j++) block(p.gray, j * 0.141 * s, y, -0.41, 0.032, 0.068, 0.011);
      if (i === 2) {
        block(p.gold, 0.244 * s, y - 0.022, 0.423, 0.101, 0.085, 0.018);
        ell(p.night, 0.217 * s, y - 0.049, 0.438, 0.047, 0.058, 0.014);
        rod(p.slate, [0.137 * s, y + 0.018, 0.469], [0.362 * s, y + 0.086, 0.452], 0.035);
      } else
        for (let j = 0; j < 3; j++)
          block(p.slate, s * (0.082 + j * 0.148), y - 0.051, 0.411, 0.043, 0.059, 0.023);
    }
  }
  crown(1.907);
  return m;
}
function thunder(awake: boolean) {
  const { m, head, ell, rod, feet, crown } = sculpt();
  feet(p.white, 0.343, 1.145);
  ell(p.paper, 0, 0.767, -0.039, 0.664, 0.638, 0.56);
  head(p.white, 0, 1.349, 0.109, 0.53, 0.419, 0.447, true, 0.014, 0.974);
  crown(1.773, 1.084);
  for (const s of sides) {
    wing(m, s, [s * 0.483, 0.824, -0.01], awake ? 0.951 : 0.83, p.white, awake ? p.gold : p.cloud);
    ell(p.red, s * 0.225, 1.509, 0.491, 0.148, 0.059, 0.061, 0, 0, s * 0.381);
    m.part(15);
    ell(p.slate, 0.223 * s, 0.697, -0.593, 0.195, 0.119, 0.48, -0.196, -0.251 * s);
    m.part(0);
    for (let j = 0; j < 3; j++) {
      const x = (0.167 + j * 0.104) * s;
      ell(p.cloud, x, 0.854 - (j % 2) * 0.144, 0.461 - j * 0.02, 0.071, 0.091, 0.051);
    }
    const c = awake ? p.cream : p.gold;
    for (const side of sides) {
      const x = s * (side === 1 ? 0.871 : 0.997),
        y = side === 1 ? 1.779 : 0.569;
      rod(c, [x, y, 0], [x - 0.146 * s, y - 0.225, 0], 0.022, 0.059, 4);
      rod(c, [x - 0.146 * s, y - 0.225, 0], [x + 0.052 * s, y - 0.216, 0], 0.059, 0.041, 4);
      rod(c, [x + 0.052 * s, y - 0.216, 0], [x - 0.093 * s, y - 0.483, 0], 0.048, 0.002, 4);
    }
  }
  rod(p.night, [0, 1.271, 0.513], [0, 1.147, 0.744], 0.11, 0.006, 6);
  return m;
}
export const nagano = {
  'nagano-yukemuri-zaru': () => monkeys(false),
  'nagano-yukemuri-oyabun': () => monkeys(true),
  'nagano-retasuke': () => lettuce(false),
  'nagano-retasu-zamurai': () => lettuce(true),
  'nagano-zaru-soban': () => soba(false),
  'nagano-oomori-soba': () => soba(true),
  'nagano-wakasagin': () => smelt(false),
  'nagano-koori-wakasagi': () => smelt(true),
  'nagano-midboss-karasu-jo': castle,
  'nagano-boss-inazuma-raicho': () => thunder(false),
  'nagano-boss-inazuma-raicho.p0': () => thunder(true),
};
