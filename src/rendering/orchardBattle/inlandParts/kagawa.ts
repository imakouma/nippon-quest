import {
  band,
  body,
  boots,
  crown,
  eye,
  face,
  flame,
  glint,
  model,
  p,
  path,
  shape,
  sides,
  sprout,
  twinHead,
  type Builders,
  type Vec,
  PI,
  sin,
  cos,
} from './parts';
import { pincers } from './tottori';

function olives() {
  const m = model();
  const skin = body(m, p.leaf, [0, 0.798, 0], [0.653, 0.714, 0.589]);
  face(m, skin, 0.819, 0.227, 1, 'stern');
  boots(m, p.green, 0.276, 0.768);
  m.rod(p.forest, [0, 1.346, 0], [0, 1.826, 0], 0.148, 0.091, 11);
  for (const s of sides) {
    m.ell(p.green, s * 0.291, 1.526, -0.056, 0.347, 0.091, 0.12, 0, 0, s * 0.386);
    m.ell(p.leaf, s * 0.648, 0.693, 0.041, 0.153, 0.12, 0.094);
    sprout(m, 0.414 * s, 1.566, 0, s * 0.691);
    for (let j = 0; j < 3; j++)
      m.ell(
        p.indigo,
        s * (0.581 + 0.114 * (j % 2)),
        1.451 - j * 0.074,
        j * 0.082,
        0.096,
        0.131,
        0.091,
        0,
        0,
        0.241 * s,
      );
  }
  return m;
}

function uchiwa(storm: boolean) {
  const m = model();
  const w = storm ? 0.718 : 0.624;
  const skin = body(m, p.paper, [0, 0.999, 0], [w, 0.656, 0.313], 0.846);
  face(m, skin, 0.983, 0.213, 1, storm ? 'stern' : 'smile');
  m.rod(p.tan, [0, 0.033, 0], [0, 0.561, 0], 0.067, 0.093);
  band(m, p.brown, 0.101, 0.08, 0.08, 0.026);
  m.ell(p.aqua, 0, 0.604, -0.059, 0.53, 0.296, 0.316);
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.288;
    path(m, p.sand, 0.021, [
      [0, 0.348, -0.087],
      [w * 0.688 * sin(a), 0.824 + 0.117 * cos(a), -0.344],
      [w * sin(a), 0.969 + 0.633 * cos(a), -0.053],
    ]);
  }
  for (const s of sides) {
    for (let j = 0; j < (storm ? 4 : 2); j++) {
      const x = s * (w - 0.058 + j * 0.084),
        y = 0.871 + 0.086 * j;
      m.ell(j % 2 ? p.teal : p.aqua, x, y, 0, 0.119, 0.31, 0.177, 0, 0, s * (j * 0.077 - 0.374));
    }
    m.ell(p.mint, s * 0.704, 0.451, 0.053, 0.115, 0.052, 0.109);
    m.ell(p.aqua, s * 0.781, 0.321, 0.074, 0.05, 0.051, 0.069);
  }
  if (storm) {
    m.ell(p.teal, 0, 1.557, 0, 0.445, 0.116, 0.225);
    m.ell(p.mint, 0, 1.485, 0.056, 0.527, 0.081, 0.19);
  }
  return m;
}

// Four ring surfaces leave the square coin hole open through the centre.
function coinCrab(large: boolean) {
  const m = model(),
    r = large ? 0.765 : 0.665,
    y = 0.758;
  function ring(j: number, inner: boolean, front: boolean): Vec {
    const a = (j * PI) / 16,
      x = cos(a),
      v = sin(a);
    const k = inner ? 0.176 / Math.max(Math.abs(x), Math.abs(v)) : r;
    return [x * k, y + v * k, (front ? 1 : -1) * (inner ? 0.294 : 0.204)];
  }
  for (let j = 0; j < 32; j++) {
    const u = ring(j, false, true),
      v = ring(j + 1, false, true),
      a = ring(j, true, true),
      b = ring(j + 1, true, true);
    const u2 = ring(j, false, false),
      v2 = ring(j + 1, false, false),
      a2 = ring(j, true, false),
      b2 = ring(j + 1, true, false);
    m.face(p.sand, u, v, b, a);
    m.face(p.amber, u2, a2, b2, v2);
    m.face(p.tan, u, u2, v2, v);
    m.face(p.brown, a, b, b2, a2);
    for (const s of sides) m.rod(p.orange, [u[0], u[1], s * 0.203], [v[0], v[1], s * 0.203], 0.041);
  }
  for (const s of sides) {
    m.rod(p.bark, [s * 0.264, 1.207, 0], [s * 0.367, 1.593, 0], 0.049, 0.04);
    eye(m, s * 0.367, 1.657, 0, 1.091);
    m.ell(p.blush, s * 0.412, 1.109, 0.245, 0.072, 0.036, 0.019);
    if (large)
      for (const k of sides) body(m, p.amber, [s * 0.423, y + 0.149 * k, 0.25], [0.056, 0.082, 0.022], 0.3);
  }
  path(m, p.night, 0.022, [
    [-0.134, 1.136, 0.273],
    [0, 1.101, 0.268],
    [0.134, 1.136, 0.273],
  ]);
  pincers(m, large, true);
  return m;
}

function reflection(sunset: boolean) {
  const m = model();
  for (const s of sides) {
    const x = 0.463 * s;
    twinHead(m, p.sky, x, 1.094, 0.409, 0.478, 0.404, false);
    m.ell(p.azure, x, 0.261, 0, 0.401, 0.216, 0.352);
    m.ell(p.sky, x, 0.351, 0, 0.364, 0.171, 0.333);
    band(m, sunset ? p.orange : p.ice, 0.41, 0.346, 0.339, 0.032, x);
    shape(m, p.ice, [
      [x, 0.509, 0, 0.017],
      [x, 0.726, 0, 0.197],
      [x, 1.029, -0.029, 0.373],
      [x, 1.491, -0.039, 0.238],
      [x, 1.735, -0.025, 0.015],
    ]);
    for (const i of sides) m.ell(p.blue, x + 0.277 * i, 0.124, 0.096, 0.104, 0.094, 0.131);
    if (sunset) {
      m.rod(p.apricot, [x, 1.198, 0], [x, 1.343, 0], 0.402, 0.359, 23);
      m.ell(p.gold, x, 1.263, 0.383, 0.114, 0.074, 0.033);
    } else glint(m, x + 0.119 * s, 1.271, 0.337, 0.06);
  }
  return m;
}
function udon(blue: boolean) {
  const m = model(),
    c = blue ? p.blue : p.red;
  m.rod(c, [0, 0.067, 0], [0, 0.479, 0], 0.463, 0.861, 32);
  band(m, p.gold, 0.087, 0.453, 0.45, 0.044);
  band(m, p.gold, 0.476, 0.854, 0.85, 0.053);
  m.ell(p.tan, 0, 0.491, 0, 0.842, 0.082, 0.822);
  for (let i = 0; i < 3; i++) band(m, p.cream, 0.501 + 0.029 * i, 0.79 - 0.099 * i, 0.776 - 0.082 * i, 0.043);
  shape(m, p.paper, [
    [0, 0.459, 0, 0.426],
    [0.094, 0.749, -0.084, 0.403],
    [0, 1.039, -0.166, 0.387],
    [0, 1.371, 0, 0.446],
  ]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.13;
    path(m, p.white, 0.05, [
      [x, 0.557, 0.373],
      [x + 0.059, 0.775, 0.318],
      [x, 0.963, 0.287],
      [x, 1.14, 0.313],
    ]);
    m.ell(p.leaf, x, 0.701 + i * 0.035, 0.424, 0.044, 0.028, 0.031);
  }
  const skin = body(m, p.white, [0, 1.453, 0], [0.567, 0.499, 0.514], 0.725);
  face(m, skin, 1.538, 0.235, 1, 'stern');
  body(m, p.night, [0, 1.305, 0.511], [0.275, 0.089, 0.048], 0.48);
  m.ell(c, 0, 1.28, 0.558, 0.163, 0.04, 0.013);
  for (const s of sides) {
    flame(m, s * 0.586, 1.243, -0.083, 1.168, blue);
    flame(m, s * 0.762, 1.186, -0.194, 0.798, blue);
    m.ell(p.cloud, s * 0.481, 0.882, 0, 0.313, 0.139, 0.187, 0, 0, s * 0.637);
    m.ell(p.paper, s * 0.707, 1.041, 0.004, 0.144, 0.148, 0.141);
    if (blue)
      for (let i = 0; i < 3; i++)
        m.ell(
          p.sky,
          s * (0.476 + 0.093 * i),
          1.47 + i * 0.155,
          -0.196,
          0.121,
          0.285,
          0.125,
          0,
          0,
          -s * 0.445,
        );
  }
  crown(m, 1.913, 0.264);
  return m;
}
export const kagawa: Builders = {
  'kagawa-minoribu': olives,
  'kagawa-aogin': () => uchiwa(false),
  'kagawa-tsumuji-uchiwa': () => uchiwa(true),
  'kagawa-zenigani': () => coinCrab(false),
  'kagawa-oozenigani': () => coinCrab(true),
  'kagawa-mizukagami': () => reflection(false),
  'kagawa-sorautsushi': () => reflection(true),
  'kagawa-boss-oudon-ryu': () => udon(false),
  'kagawa-boss-oudon-ryu.p0': () => udon(true),
};
