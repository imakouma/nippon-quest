import { sculpt, p, sides, blossom, sin, cos, tau } from '../centralParts/parts';
import { shape } from '../heroShape';

function canine(fox: boolean, adult: boolean) {
  const { m, rod, ell, head, flame, loop } = sculpt();
  const color = fox ? p.orange : p.sand;
  ell(color, 0, 0.608, -0.096, 0.443, 0.525, 0.472);
  for (const s of sides) {
    m.part(11);
    ell(color, s * 0.312, 0.34, -0.264, 0.208, 0.236, 0.269);
    m.part(12);
    ell(color, s * 0.222, 0.349, 0.167, 0.133, 0.29, 0.151);
    ell(fox ? p.night : p.paper, s * 0.222, 0.099, 0.221, 0.156, 0.106, 0.19);
    m.part(0);
    ell(p.paper, s * 0.097, 0.68, 0.323, 0.211, 0.36, 0.115, 0, 0, -s * 0.21);
    if (fox && adult)
      for (let i = 0; i < 4; i++) flame(s * (0.4 + i * 0.069), 0.54 + i * 0.133, -0.044, 0.133);
  }
  head(color, 0, 1.173, 0.047, 0.603, 0.51, 0.506, adult, 0.071, 0.985, 0.85);
  for (const s of sides) {
    shape(m, fox ? p.night : color, [
      [s * 0.37, 1.406, -0.014, 0.234, 0.158],
      [s * 0.409, 1.675, -0.061, 0.182, 0.137],
      [s * 0.518, fox ? 2.086 : 1.897, -0.116, 0.018],
    ]);
    ell(
      fox ? p.apricot : p.blush,
      s * 0.419,
      1.663,
      0.05,
      0.105,
      fox ? 0.21 : 0.149,
      0.048,
      0,
      0,
      -s * 0.276,
    );
    ell(p.paper, s * 0.269, 1.052, 0.393, 0.275, 0.167, 0.127, 0, s * 0.309, s * 0.21);
    if (fox && adult) blossom(m, s * 0.489, 1.48, 0.291, 0.14, p.blush);
  }
  ell(p.paper, 0, 1.042, 0.521, 0.218, 0.155, 0.156);
  ell(p.ink, 0, 1.111, 0.669, 0.089, 0.053, 0.049);
  if (fox) {
    m.part(15);
    for (const s of adult ? sides : [1]) {
      shape(
        m,
        p.orange,
        [
          [0.1 * s, 0.326, -0.37, 0.127],
          [0.516 * s, 0.54, -0.605, 0.252],
          [0.776 * s, 0.867, -0.594, 0.264],
          [0.892 * s, 1.088, -0.52, 0.163],
        ],
        true,
      );
      if (adult) flame(0.883 * s, 1.014, -0.522, 0.181);
      else rod(p.paper, [0.866, 1.04, -0.526], [0.831, 1.354, -0.49], 0.18, 0.007);
    }
    m.part(0);
    flame(0, 1.576, 0.16, adult ? 0.199 : 0.123);
  } else {
    loop(p.gold, 0, 1.929, -0.049, 0.417, 0.374, 0.036);
    m.part(15);
    loop(color, 0.465, 0.739, -0.51, 0.278, 0.293, 0.143, true);
    ell(p.paper, 0.486, 0.633, -0.538, 0.149, 0.129, 0.176);
    m.part(0);
    if (adult) {
      loop(p.red, 0, 0.803, 0, 0.436, 0.44, 0.101);
      for (let j = 0; j < 2; j++)
        ell(p.red, -0.559, 0.79 + j * 0.182, -0.33, 0.414, 0.088, 0.092, 0, 0, 0.198 + j * 0.261);
      ell(p.gold, 0, 0.756, 0.49, 0.112, 0.113, 0.062);
    }
  }
  return m;
}
function serow(swift: boolean) {
  const { m, ell, head, rod, loop } = sculpt();
  const wool = swift ? p.silver : p.gray;
  for (const s of sides)
    for (const j of sides) {
      m.part(j > 0 ? 12 : 11);
      rod(p.bark, [s * 0.277, 0.081, j * 0.29], [s * 0.27, 0.61, j * 0.29], 0.089, 0.146);
      ell(p.ink, s * 0.277, 0.086, j * 0.29 + 0.036, 0.11, 0.08, 0.129);
      m.part(0);
    }
  ell(wool, 0, 0.729, -0.075, 0.488, 0.497, 0.621);
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    ell(
      swift ? p.white : p.silver,
      0.39 * sin(a),
      0.896,
      -0.12 + 0.429 * cos(a),
      0.201,
      0.32,
      0.201,
      0.46,
      0,
      0.184 * sin(a),
    );
  }
  head(wool, 0, 1.212, 0.238, 0.478, 0.458, 0.421, swift, 0.056, 0.935);
  for (const s of sides) {
    rod(p.night, [s * 0.237, 1.54, 0.143], [s * 0.258, 1.866, -0.029], 0.097, 0.066);
    rod(p.ink, [s * 0.258, 1.866, -0.029], [s * 0.221, swift ? 2.13 : 1.961, -0.339], 0.071, 0.007);
    ell(wool, s * 0.434, 1.434, 0.139, 0.217, 0.083, 0.115, 0, 0, s * 0.398);
    for (let i = 0; i < 3; i++)
      ell(
        p.paper,
        s * (0.278 + i * 0.079),
        1.016 + i * 0.041,
        0.493 - i * 0.073,
        0.086,
        0.188,
        0.097,
        0,
        0,
        s * 0.418,
      );
  }
  ell(p.beige, 0, 1.069, 0.65, 0.199, 0.123, 0.105);
  ell(p.ink, 0, 1.12, 0.743, 0.084, 0.045, 0.049);
  if (swift) {
    loop(p.ochre, 0, 0.822, 0.106, 0.491, 0.51, 0.069);
    for (let j = 0; j < 18; j++)
      ell(
        p.gold,
        0.494 * sin((j * tau) / 18),
        0.82,
        0.106 + 0.517 * cos((j * tau) / 18),
        0.103,
        0.069,
        0.09,
        0,
        0,
        0.46,
      );
    m.part(19);
    for (let j = 0; j < 3; j++)
      loop(p.mint, 0.04 * j, 0.13 + j * 0.109, -0.066, 0.59 + j * 0.077, 0.486, 0.02);
    m.part(0);
  }
  return m;
}
function bear(frozen: boolean) {
  const { m, ell, head, feet, block, rod, gem } = sculpt();
  feet(p.bark, 0.342, 1.229);
  ell(p.brown, 0, 0.879, 0, 0.641, 0.779, 0.518);
  ell(p.sand, 0, 0.764, 0.393, 0.434, 0.499, 0.162);
  head(p.brown, 0, 1.61, 0.093, 0.621, 0.511, 0.548, true, 0.02, 1.124);
  for (const s of sides) {
    ell(p.brown, s * 0.472, 1.977, 0.012, 0.198, 0.188, 0.146);
    ell(p.sand, s * 0.478, 1.991, 0.117, 0.12, 0.115, 0.067);
    m.part(13);
    rod(p.brown, [s * 0.495, 1.14, 0], [s * 0.908, 1.84, 0.094], 0.24, 0.177);
    ell(p.bark, s * 0.921, 1.877, 0.096, 0.256, 0.261, 0.202);
    for (let j = -1; j <= 1; j++)
      rod(
        p.paper,
        [s * 0.924 + j * 0.102, 2.023, 0.13],
        [s * 0.949 + j * 0.116, 2.214 - 0.039 * Math.abs(j), 0.189],
        0.056,
        0.003,
      );
    for (let j = 0; j < (frozen ? 4 : 2); j++) {
      block(
        j % 2 ? p.ice : p.sky,
        s * (0.57 + j * 0.109),
        1.165 + 0.147 * j,
        0.128,
        0.206,
        0.153,
        0.227,
        0.439,
      );
      if (frozen) gem(s * (0.847 + 0.196 * (j % 2)), 0.561 + j * 0.218, 0.04, 0.096, p.sky);
    }
    m.part(0);
    if (frozen) ell(p.ice, s * 0.225, 1.603, 0.623, 0.059, 0.053, 0.034);
  }
  ell(p.sand, 0, 1.467, 0.566, 0.27, 0.197, 0.163);
  ell(p.ink, 0, 1.543, 0.71, 0.116, 0.066, 0.06);
  ell(p.teal, 0.036, 1.345, 0.747, 0.464, 0.122, 0.106);
  ell(p.mint, 0.035, 1.309, 0.789, 0.418, 0.071, 0.072);
  ell(p.night, -0.299, 1.365, 0.822, 0.027, 0.027, 0.019);
  for (const s of sides) ell(p.teal, 0.499, 1.34 + s * 0.064, 0.733, 0.128, 0.055, 0.042, 0, 0, s * 0.604);
  return m;
}
function tiger(radiant: boolean) {
  const { m, ell, head, rod, loop } = sculpt();
  const light = radiant ? p.cream : p.gold;
  const n = radiant ? 24 : 14;
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n,
      r = radiant ? 1.235 : 0.971;
    rod(
      j % 2 ? light : p.ochre,
      [0.593 * sin(a), 1.264 + 0.603 * cos(a), -0.557],
      [r * sin(a), 1.264 + r * cos(a), -0.557],
      0.13,
      0.005,
    );
  }
  loop(light, 0, 1.264, -0.557, 0.749, 0.749, 0.062, true);
  ell(p.orange, 0, 0.731, -0.146, 0.681, 0.58, 0.67);
  for (const s of sides) {
    m.part(12);
    ell(p.orange, s * 0.427, 0.449, 0.153, 0.238, 0.429, 0.234);
    ell(p.cream, s * 0.421, 0.177, 0.319, 0.251, 0.176, 0.279);
    for (let j = -1; j <= 1; j++) ell(p.white, s * 0.421 + 0.103 * j, 0.118, 0.539, 0.045, 0.069, 0.081);
    m.part(0);
    for (let j = 0; j < 3; j++)
      ell(j === 1 ? p.ochre : light, s * 0.607, 0.749 + 0.133 * j, -0.03, 0.294, 0.125, 0.428);
  }
  head(p.orange, 0, 1.348, 0.161, 0.656, 0.553, 0.556, true, 0.038, 1.19, 0.857);
  for (const s of sides) {
    ell(p.orange, s * 0.476, 1.756, 0.067, 0.195, 0.179, 0.142);
    ell(p.night, s * 0.475, 1.763, 0.166, 0.117, 0.107, 0.071);
    for (let j = 0; j < 3; j++)
      ell(p.night, s * 0.499, 1.199 + 0.134 * j, 0.495, 0.161, 0.032, 0.06, 0, s * 0.669, s * 0.28);
    ell(p.paper, s * 0.14, 1.168, 0.669, 0.173, 0.125, 0.102);
    rod(p.white, [s * 0.188, 1.128, 0.717], [s * 0.177, 0.934, 0.721], 0.063, 0.002);
    if (radiant) ell(p.white, s * 0.268, 1.373, 0.691, 0.069, 0.071, 0.03);
  }
  for (let j = -1; j <= 1; j++)
    rod(p.night, [0.179 * j, 1.811, 0.454], [0.116 * j, 1.578 + 0.061 * Math.abs(j), 0.699], 0.061, 0.012);
  ell(p.brick, 0, 1.257, 0.773, 0.093, 0.059, 0.044);
  m.part(15);
  shape(
    m,
    p.orange,
    [
      [0, 0.472, -0.529, 0.093],
      [0.483, 0.409, -0.706, 0.094],
      [0.871, 0.674, -0.643, 0.089],
      [0.997, 1.011, -0.46, 0.075],
    ],
    true,
  );
  ell(p.ink, 0.997, 1.011, -0.463, 0.094, 0.157, 0.089);
  m.part(0);
  return m;
}
export const beasts = {
  'hokkaido-kitakon': () => canine(true, false),
  'hokkaido-homura-gitsune': () => canine(true, true),
  'akita-akitainu': () => canine(false, false),
  'akita-chuken-maru': () => canine(false, true),
  'iwate-iwa-kamoshika': () => serow(false),
  'iwate-hayate-kamoshika': () => serow(true),
  'hokkaido-boss-higuma-daio': () => bear(false),
  'hokkaido-boss-higuma-daio.p0': () => bear(true),
  'iwate-boss-konjiki-no-tora': () => tiger(false),
  'iwate-boss-konjiki-no-tora.p0': () => tiger(true),
};
