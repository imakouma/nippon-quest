import { p, sides, sin, cos, tau, sculpt, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';
import { dragonHead } from './parts';

function berry(prince: boolean) {
  const { m, ell, rod, head, feet } = sculpt();
  feet(p.red, 0.157, 0.704);
  const surface = head(p.red, 0, 0.837, 0, 0.617, 0.661, 0.573, prince, 0.109, 0.908);
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 12; i++) {
      const a = ((i + j * 0.45) * tau) / 12,
        y = 0.406 + 0.241 * j;
      if (cos(a) > 0.559 && j > 0 && j < 3) continue;
      const r = surface(0, y);
      ell(p.cream, 1.07 * r * sin(a), y, r * cos(a), 0.033, 0.061, 0.033);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    ell(p.green, 0.204 * sin(a), 1.42, 0.204 * cos(a), 0.146, 0.077, 0.361, 0.323, a);
  }
  rod(p.leaf, [0, 1.47, 0], [0.044, 1.647, 0], 0.063, 0.031);
  for (const s of sides) {
    m.part(13);
    ell(p.brick, s * 0.541, 0.716, 0.064, 0.204, 0.105, 0.103, 0, 0, s * (prince ? 0.337 : -0.256));
    m.part(0);
    if (prince) ell(p.green, s * 0.368, 0.79, -0.277, 0.365, 0.679, 0.285, 0, 0, s * 0.46);
  }
  if (prince) {
    blossom(m, -0.186, 1.545, 0.26, 0.227);
    m.part(14);
    rod(p.green, [0.749, 0.151, 0.093], [0.836, 1.406, 0.085], 0.042);
    blossom(m, 0.835, 1.435, 0.097, 0.242);
    m.part(0);
  }
  return m;
}

function dumpling(warrior: boolean) {
  const { m, head, ell, rod, feet, flame } = sculpt();
  feet(p.brown, 0.38);
  ell(p.tan, 0, 0.314, 0, 0.886, 0.158, 0.467);
  head(p.beige, 0, 0.723, 0, 0.841, 0.549, 0.435, warrior, -0.056, 1.02, 0.8);
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.279;
    ell(p.paper, 0.797 * sin(a), 0.695 + 0.554 * cos(a), 0, 0.148, 0.175, 0.208, 0.325, 0, -a + 0.284);
  }
  for (let i = -1; i <= 1; i++)
    flame(i * 0.318, 1.322 - 0.087 * i * i, 0.028, (warrior ? 0.259 : 0.153) - 0.037 * i * i);
  m.part(13);
  for (const s of sides) ell(p.beige, s * 0.836, 0.579, 0.113, 0.216, 0.114, 0.129, 0, 0, -0.43 * s);
  m.part(0);
  if (warrior) {
    ell(p.red, 0, 0.937, 0, 0.878, 0.082, 0.472);
    for (const s of sides)
      ell(p.brick, -0.857, 0.912 + 0.105 * s, -0.144, 0.331, 0.077, 0.085, 0, 0, s * 0.396);
    m.part(14);
    rod(p.bark, [0.896, 0.524, 0.411], [1.073, 1.26, 0.184], 0.064);
    ell(p.night, 0.885, 0.527, 0.399, 0.418, 0.454, 0.13);
    ell(p.slate, 0.885, 0.527, 0.508, 0.364, 0.401, 0.069);
    for (const i of [-1, 0, 1])
      ell(p.sand, 0.894 + i * 0.179, 0.493, 0.577, 0.081, 0.193, 0.069, 0, 0, 0.248 * i);
    m.part(0);
  }
  return m;
}

function cow(adult: boolean) {
  const { m, head, ell, rod, band } = sculpt();
  const breadth = adult ? 0.655 : 0.498;
  ell(p.white, 0, 0.687, -0.252, breadth, 0.501, 0.71);
  ell(p.ink, 0, 0.74, -0.712, 0.461, 0.408, 0.311);
  for (const s of sides) {
    for (const z of [-0.614, 0.111]) {
      const x = s * breadth * 0.696;
      m.part(z > 0 ? 12 : 11);
      rod(p.paper, [x, 0.108, z], [x, 0.592, z], 0.125, 0.166);
      ell(p.ink, x, 0.108, z, 0.149, 0.111, 0.169);
      m.part(0);
    }
    ell(p.ink, s * 0.664, 1.347, 0.17, 0.254, 0.122, 0.132, 0.034, 0, s * 0.173);
    ell(p.blush, s * 0.707, 1.34, 0.271, 0.12, 0.048, 0.039, 0, 0, s * 0.173);
    shape(
      m,
      p.sand,
      [
        [0.327 * s, 1.372, 0.153, 0.113],
        [0.521 * s, 1.546, 0.15, 0.102],
        [s * (adult ? 0.81 : 0.614), adult ? 1.68 : 1.592, 0.18, 0.055],
        [s * (adult ? 0.914 : 0.635), adult ? 1.916 : 1.697, 0.231, 0.003],
      ],
      true,
    );
  }
  head(p.white, 0, 1.148, 0.285, 0.608, 0.484, 0.486, adult, 0.031, 1);
  ell(p.ink, -0.285, 1.481, 0.377, 0.234, 0.161, 0.214);
  ell(p.blush, 0, 0.942, 0.722, 0.349, 0.176, 0.155);
  for (const s of sides) ell(p.berry, s * 0.131, 0.967, 0.865, 0.042, 0.052, 0.019);
  band(p.brick, 0.66, 0.419, 0.084, 0.44, 0, 0.126);
  band(p.gold, 0.487, adult ? 0.21 : 0.139, adult ? 0.259 : 0.171, 0.082, 0, 0.547);
  ell(p.ochre, 0, 0.362, 0.55, 0.064, 0.082, 0.063);
  if (adult)
    for (let j = 0; j < 3; j++)
      rod(p.leaf, [0.202, 0.819, 0.812], [0.49, 0.844 - 0.127 * j, 0.894], 0.027, 0.009);
  return m;
}

function tuff() {
  const { m, block, head, rod, crown } = sculpt();
  for (const s of sides) {
    m.part(11);
    block(p.gray, s * 0.355, 0.227, 0, 0.281, 0.222, 0.398);
    m.part(13);
    block(p.silver, s * 0.818, 1.042, 0, 0.269, 0.259, 0.317);
    block(p.slate, s * 0.959, 0.802, 0.036, 0.189, 0.308, 0.211);
    m.part(14);
    block(p.gray, s * 0.964, 0.553, 0.17, 0.299, 0.282, 0.366);
    for (let j = -1; j <= 1; j++) block(p.silver, s * 0.957 + j * 0.154, 0.516, 0.544, 0.067, 0.136, 0.044);
    m.part(0);
  }
  block(p.gray, 0, 0.754, 0, 0.59, 0.361, 0.367);
  head(p.silver, 0, 1.404, 0, 0.527, 0.349, 0.391, true, 0.01, 1, 0.202);
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      rod(p.slate, [j * 0.203, 0.63, 0.372 * s], [j * 0.201 + 0.123, 0.855, 0.372 * s], 0.027);
      block(p.brown, 0.504 * s, 1.338 + 0.074 * sin(j * 3), j * 0.136, 0.038, 0.045, 0.035);
      block(p.tan, 0.27 * j * 0.65, 1.639, s * 0.392, 0.033, 0.024, 0.03);
    }
  }
  crown(1.77);
  return m;
}

function waterfall(frozen: boolean) {
  const { m, head, rod, ell, surf, crown, gem } = sculpt();
  const foam = frozen ? p.white : p.sky;
  surf(1.126);
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    rod(
      j % 2 ? foam : frozen ? p.ice : p.azure,
      [0.764 * sin(a), 0.179, 0.517 * cos(a)],
      [0.384 * sin(a), 1.18, 0.277 * cos(a)],
      0.159,
      0.114,
    );
    ell(foam, 0.851 * sin(a), 0.255, 0.519 * cos(a), 0.174, 0.126, 0.134);
    if (frozen) gem(1.094 * sin(a), 1.07 + 0.65 * sin(a * 4), 0.536 * cos(a), 0.069, p.ice);
  }
  head(frozen ? p.sky : p.azure, 0, 1.48, 0.094, 0.631, 0.529, 0.558, true, 0.072, 1.17);
  dragonHead(m, frozen ? p.ice : p.sky, foam, 1.48);
  crown(2.012, 1.031);
  return m;
}

export const tochigi = {
  'tochigi-ichigoro': () => berry(false),
  'tochigi-ichigo-ouji': () => berry(true),
  'tochigi-gyozan': () => dumpling(false),
  'tochigi-gyozamurai': () => dumpling(true),
  'tochigi-bellmoo': () => cow(false),
  'tochigi-go-bellmoo': () => cow(true),
  'tochigi-midboss-oyaishi-don': tuff,
  'tochigi-boss-kegon-ryuo': () => waterfall(false),
  'tochigi-boss-kegon-ryuo.p0': () => waterfall(true),
};
