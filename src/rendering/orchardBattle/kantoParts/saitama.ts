import { p, sides, sin, cos, tau, sculpt } from '../centralParts/parts';

function haniwa(warrior: boolean) {
  const { m, ell, rod, block, band } = sculpt();
  band(p.tan, 0.495, 0.42, 0.941, 0.34);
  band(p.brown, 0.061, 0.421, 0.063);
  ell(p.tan, 0, 1.24, 0, 0.427, 0.519, 0.388);
  for (const s of sides) {
    ell(p.bark, s * 0.161, 1.297, 0.358, 0.072, 0.101, 0.027);
    const h = s > 0 || warrior ? 0.452 : 1.367;
    m.part(13);
    rod(p.tan, [s * 0.282, 0.86, 0], [s * 0.65, 0.842, 0.04], 0.121);
    rod(p.tan, [s * 0.65, 0.842, 0.04], [s * 0.652, h, 0.071], 0.118);
    ell(p.tan, s * 0.65, 0.833, 0.038, 0.12, 0.121, 0.117);
    m.part(14);
    ell(p.tan, s * 0.651, h, 0.071, 0.12, 0.122, 0.122);
    m.part(0);
  }
  ell(p.bark, 0, 1.069, 0.369, 0.061, 0.092, 0.02);
  if (warrior) {
    for (let j = 0; j < 3; j++)
      band(j === 1 ? p.sand : p.brown, 0.467 + j * 0.153, 0.485 - j * 0.016, 0.148, 0.453 - j * 0.015);
    band(p.brown, 1.513, 0.487, 0.105);
    ell(p.brown, 0, 1.532, 0, 0.438, 0.271, 0.421);
    block(p.sand, 0, 1.81, 0, 0.036, 0.132, 0.277);
    m.part(14);
    block(p.brown, 0.581, 0.624, 0.325, 0.293, 0.41, 0.082);
    for (let j = -1; j <= 1; j++) block(p.sand, 0.582, 0.625 + j * 0.223, 0.409, 0.253, 0.034, 0.031);
    m.part(0);
  }
  return m;
}

function leek(lancer: boolean) {
  const { m, ell, head, rod, band, feet } = sculpt();
  feet(p.beige, 0.143, 0.54);
  head(p.white, 0, 0.763, 0, 0.356, 0.631, 0.345, lancer, 0.022, 0.745, 0.701);
  band(p.sprout, 1.207, 0.348, 0.247, 0.284);
  for (let i = -1; i <= 1; i++) {
    rod(
      i ? p.leaf : p.green,
      [i * 0.098, 1.239, 0],
      [i * 0.384, 1.942 - 0.137 * i * i, -0.075],
      0.149,
      0.113,
    );
    ell(p.forest, i * 0.384, 1.944 - 0.137 * i * i, -0.075, 0.09, 0.024, 0.089, 0, 0, -i * 0.36);
  }
  m.part(13);
  for (const s of sides)
    ell(p.white, s * 0.39, 0.567, 0.058, 0.098, 0.197, 0.093, 0, 0, -s * (lancer ? 1.03 : 0.473));
  m.part(0);
  if (lancer) {
    band(p.green, 1.09, 0.412, 0.105);
    for (const s of sides) ell(p.green, s * 0.353, 1.171, 0, 0.129, 0.42, 0.282, 0, 0, -s * 0.253);
    m.part(14);
    rod(p.paper, [0.449, 0.221, 0.13], [0.771, 1.491, 0.02], 0.064, 0.065);
    for (let i = -1; i <= 1; i++)
      rod(p.leaf, [0.768, 1.485, 0.02], [0.902 + i * 0.119, 1.875, 0.014], 0.058, 0.021);
    m.part(0);
  }
  return m;
}

function senbei(shield: boolean) {
  const { m, head, ell, block, flame, feet } = sculpt();
  feet(p.brown, 0.226);
  const skin = head(p.sand, 0, 0.863, 0, 0.72, 0.724, 0.258, shield, 0.095, 1);
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18,
      x = 0.602 * sin(a),
      y = 0.863 + 0.602 * cos(a);
    for (const s of sides) ell(p.brown, x, y, s * skin(x, y), 0.05, 0.046, 0.032);
  }
  block(p.forest, 0, 0.424, 0, 0.541, 0.148, 0.253);
  m.part(13);
  for (const s of sides) ell(p.tan, s * 0.722, 0.726, 0, 0.129, 0.221, 0.131, 0, 0, -s * 0.617);
  m.part(0);
  for (let j = -1; j <= 1; j++) flame(j * 0.221, 1.474, 0, 0.207 - 0.085 * j * j);
  if (shield) {
    m.part(14);
    ell(p.tan, 0.725, 0.721, 0.323, 0.489, 0.52, 0.133);
    ell(p.sand, 0.725, 0.721, 0.379, 0.429, 0.45, 0.111);
    for (let j = 0; j < 9; j++)
      ell(
        p.brown,
        0.725 + 0.309 * sin((j * tau) / 9),
        0.721 + 0.349 * cos((j * tau) / 9),
        0.461,
        0.052,
        0.064,
        0.023,
      );
    block(p.night, 0.725, 0.721, 0.468, 0.124, 0.456, 0.042);
    m.part(0);
  }
  return m;
}

function bellTower() {
  const { m, rod, block, head, band, crown, ell } = sculpt();
  for (const s of sides) {
    for (const t of sides) rod(p.brown, [s * 0.464, 0, t * 0.339], [s * 0.328, 1.766, t * 0.281], 0.077);
    for (let j = 0; j < 3; j++) block(p.tan, 0, 0.184 + j * 0.156, s * 0.335, 0.412, 0.066, 0.044);
    for (let j = 0; j < 2; j++)
      ell(p.mint, s * (0.644 + 0.143 * j), 0.962, 0, 0.044, 0.238 + j * 0.099, 0.067);
  }
  for (let j = 0; j < 3; j++) {
    const w = 0.637 - 0.065 * j,
      y = 0.524 + j * 0.602;
    block(p.slate, 0, y, 0, w, 0.06, w * 0.782);
    block(p.night, 0, y + 0.08, 0, w - 0.148, 0.051, w * 0.734);
  }
  head(p.teal, 0, 0.889, 0, 0.31, 0.235, 0.288, true, 0.027, 0.629, 0.576);
  band(p.ochre, 0.718, 0.365, 0.065, 0.306);
  for (let j = -1; j <= 1; j++) block(p.tan, j * 0.163, 1.495, 0, 0.066, 0.19, 0.271);
  crown(1.89, 0.862);
  return m;
}

function float(final: boolean) {
  const { m, rod, head, block, ell, crown, gem } = sculpt();
  block(p.brown, 0, 0.44, 0, 0.863, 0.09, 0.582);
  block(p.brick, 0, 0.711, 0, 0.686, 0.21, 0.491);
  head(p.red, 0, 1.111, 0, 0.572, 0.304, 0.446, true, 0.006, 0.991, 0.229);
  for (let j = 0; j < 2; j++) {
    block(p.ochre, 0, 1.432 + j * 0.177, 0, 0.89 - 0.211 * j, 0.094, 0.643 - 0.172 * j);
    block(p.brick, 0, 1.436 + j * 0.177, 0, 0.894 - 0.211 * j, 0.049, 0.662 - 0.172 * j);
  }
  for (const s of sides) {
    for (const z of [-0.311, 0.311]) {
      rod(p.bark, [s * 0.536, 0.261, z], [s * 0.814, 0.261, z], 0.258, 0.258, 18);
      rod(p.tan, [s * 0.811, 0.261, z], [s * 0.835, 0.261, z], 0.209, 0.209, 18);
      rod(p.gold, [s * 0.827, 0.261, z], [s * 0.866, 0.261, z], 0.065);
      rod(p.gold, [s * 0.726, 0.492, z], [s * 0.726, 1.441, z], 0.034);
      for (let j = 0; j < 3; j++)
        ell(final ? p.cream : p.vermilion, s * 0.737, 0.681 + j * 0.268, z, 0.123, 0.122, 0.119);
    }
    rod(p.gold, [s * 0.7, 1.414, 0], [s * 0.993, 1.676, 0], 0.096, 0.007);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        r = final ? 0.559 : 0.338,
        x = 0.887 * s,
        y = 1.732 + 0.092 * s;
      rod(
        i % 2 ? p.blush : p.gold,
        [x + r * 0.32 * sin(a), y + r * 0.32 * cos(a), -0.573],
        [x + r * sin(a), y + r * cos(a), -0.562],
        0.033,
        0.011,
      );
      if (final) gem(x + r * sin(a), y + r * cos(a), -0.562, 0.064, p.cream);
    }
  }
  for (let j = -3; j <= 3; j++) gem(j * 0.171, 0.652, 0.498, 0.075, p.gold);
  crown(1.747, 1.133);
  return m;
}

export const saitama = {
  'saitama-haniwaltz': () => haniwa(false),
  'saitama-haniwa-musha': () => haniwa(true),
  'saitama-negi-boya': () => leek(false),
  'saitama-negi-lancer': () => leek(true),
  'saitama-parissen': () => senbei(false),
  'saitama-dai-barissen': () => senbei(true),
  'saitama-midboss-gon-yagura': bellTower,
  'saitama-boss-yomatsuri-daio': () => float(false),
  'saitama-boss-yomatsuri-daio.p0': () => float(true),
};
