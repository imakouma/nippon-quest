import {
  p,
  model,
  body,
  boots,
  head,
  eyes,
  crown,
  band,
  shape,
  leaf,
  pipe,
  sides,
  circle,
  blossom,
  flare,
  type Vec,
} from './parts';

function ramen(extra: boolean) {
  const m = model(),
    r = extra ? 0.932 : 0.785;
  m.rod(p.brick, [0, 0.026, 0], [0, 0.188, 0], 0.343, 0.403, 28);
  const skin = head(m, p.red, [0, 0.661, 0], [r, 0.554, r * 0.89], extra, 0.586, 0.234, 0.919);
  // Stop the rounded bowl below the soup; the raised rim encloses the noodles.
  for (let i = 1; i < m.vertices.length; i += 9) m.vertices[i] = Math.min(0.811, m.vertices[i]!);
  shape(m, p.red, [
    [0, 0.711, 0, r * 0.992, r * 0.878],
    [0, 0.799, 0, r * 0.991, r * 0.955],
    [0, 0.858, 0, r, r],
  ]);
  band(m, extra ? p.gold : p.paper, 0.798, r, r, 0.042);
  m.ell(p.cream, 0, 0.84, 0, r, 0.066, r, 0, 0, 0, 28);
  for (let i = 0; i < (extra ? 8 : 4); i++)
    band(
      m,
      i % 2 ? p.orange : p.yellow,
      0.901 + i * 0.05,
      0.626 - i * 0.046,
      0.577 - i * 0.048,
      0.048,
      0.03 * Math.sin(i),
      0.021 * Math.cos(i),
    );
  const meat: Vec = [-0.403, 1.047, 0.421];
  m.ell(p.brown, ...meat, 0.221, 0.156, 0.068, -0.37, 0.174);
  m.ell(p.apricot, -0.403, 1.06, 0.473, 0.16, 0.097, 0.034, -0.37, 0.174);
  for (let i = 0; i < 6; i++)
    m.ell(
      i % 2 ? p.red : p.green,
      0.175 + i * 0.069,
      0.993,
      0.532 - i * 0.061,
      0.038,
      0.109,
      0.044,
      0,
      0,
      -0.511,
    );
  for (let i = -1; i <= 1; i++) flare(m, 0.312 * i, 0.971, -0.266, (i ? 0.529 : 0.769) * (extra ? 1.28 : 1));
  if (extra)
    for (const s of sides)
      m.rod(p.brown, [s * 0.266, 0.85, -0.279], [s * 0.938, 1.692, -0.521], 0.023, 0.044);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.153;
    m.ell(extra ? p.gold : p.paper, x, 0.719, skin(x, 0.719) + 0.007, 0.047, 0.046, 0.027);
  }
  return m;
}
function berryLion() {
  const m = model();
  boots(m, p.red, 0.316, 1.13);
  const skin = head(m, p.red, [0, 0.872, 0], [0.731, 0.685, 0.658], true, 0.912, 0.234, 1.02);
  m.ell(p.ink, 0, 0.736, 0.685, 0.124, 0.075, 0.03);
  m.ell(p.blush, 0, 0.707, 0.705, 0.087, 0.035, 0.016);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++) {
      const x = (j - 4) * 0.142,
        y = 0.452 + i * 0.148;
      if (Math.abs(x) < 0.409 && Math.abs(y - 0.867) < 0.306) continue;
      const z = skin(x, y);
      if (z > 0.16) m.ell(p.gold, x, y, z, 0.023, 0.035, 0.024, 0, 0, x * 0.7, 8);
    }
  circle(16, (x, y, _, i) =>
    leaf(
      m,
      i % 2 ? p.green : p.leaf,
      [0.583 * x, 0.984 + 0.547 * y, -0.027],
      [x * (i % 2 ? 0.876 : 0.937), 1.079 + 0.678 * y, -0.24],
      0.204,
    ),
  );
  blossom(m, 0, 1.552, 0.242, 0.224);
  pipe(
    m,
    p.green,
    [
      [0, 0.658, -0.22],
      [0.532, 0.644, -0.562],
      [0.803, 0.912, -0.719],
      [0.934, 1.203, -0.69],
    ],
    0.051,
  );
  for (const s of sides) leaf(m, p.leaf, [0.923, 1.167, -0.69], [0.929 + 0.224 * s, 1.495, -0.671], 0.129);
  return m;
}
function punt(wide: boolean) {
  const m = model(),
    r = wide ? 1.206 : 0.943;
  m.ell(p.blue, 0, 0.104, 0, r * 1.017, 0.133, 0.588);
  shape(m, p.brown, [
    [0, 0.096, 0, r * 0.643, 0.209],
    [0, 0.161, 0, r * 0.847, 0.357],
    [0, 0.419, 0, r, 0.483],
    [0, 0.481, 0, r, 0.46],
    [0, 0.446, 0, 0.006],
  ]);
  band(m, p.tan, 0.422, r, 0.473, 0.052);
  band(m, p.bark, 0.281, r * 0.933, 0.412, 0.019);
  head(m, p.azure, [0, 0.847, 0.046], [0.646, 0.575, 0.527], wide, 0.828, 0.212, 0.902);
  m.rod(p.sand, [0, 1.196, 0.048], [0, 1.477, 0.048], 0.752, 0.107, 28);
  circle(16, (x, z) =>
    m.rod(p.tan, [x * 0.744, 1.195, z * 0.744 + 0.048], [x * 0.086, 1.48, z * 0.086 + 0.048], 0.012),
  );
  band(m, wide ? p.red : p.amber, 1.203, 0.75, 0.75, 0.033, 0, 0.048);
  for (let i = 0; i < 6; i++) {
    const a: Vec = [0.52 + i * 0.063, 0.045 + i * 0.297, 0.654 - i * 0.031],
      b: Vec = [a[0] + 0.063, a[1] + 0.297, a[2] - 0.031];
    m.rod(p.green, a, b, 0.034);
    m.ell(p.leaf, ...b, 0.041, 0.046, 0.041);
  }
  for (const s of sides) {
    m.ell(p.azure, s * 0.63, 0.667, 0.297, 0.139, 0.125, 0.158);
    for (let i = 0; i < 4; i++)
      m.ell(p.ice, s * (0.686 + i * 0.142), 0.135 + i * 0.029, 0.386 - i * 0.07, 0.177, 0.091, 0.099);
    if (wide)
      for (let k = 0; k < 3; k++)
        leaf(
          m,
          p.leaf,
          [s * 0.596, 1.242, -0.246],
          [s * (0.922 + k * 0.047), 1.12 - 0.169 * k, -0.329],
          0.084,
        );
  }
  return m;
}
function pottery(spin: boolean) {
  const m = model(),
    h = spin ? 0.886 : 0.793;
  if (spin) {
    m.rod(p.bark, [0, 0.018, 0], [0, 0.211, 0], 0.383, 0.497);
    m.rod(p.tan, [0, 0.173, 0], [0, 0.252, 0], 0.817, 0.817, 32);
    band(m, p.bark, 0.247, 0.811, 0.813, 0.027);
  }
  const skin = head(
    m,
    p.tan,
    [0, h, 0],
    [0.735, 0.636, 0.715],
    spin,
    h - 0.037,
    0.238,
    0.95,
    spin ? 1 : 0.722,
  );
  for (const [y, w] of [
    [h - 0.579, 0.396],
    [h + 0.578, 0.384],
  ] as const) {
    m.rod(p.brown, [0, y - 0.072, 0], [0, y + 0.067, 0], w, w, 28);
    band(m, p.sand, y + 0.06, w, w, 0.027);
  }
  if (spin)
    for (const s of sides)
      pipe(
        m,
        p.cream,
        Array.from({ length: 31 }, (_, i): Vec => {
          const a = i * 0.465,
            x = s * (0.489 + 0.0058 * i * Math.sin(a)),
            y = h + 0.0058 * i * Math.cos(a);
          return [x, y, skin(x, y) + 0.009];
        }),
        0.018,
      );
  else
    for (const d of [-0.318, -0.245, 0.205, 0.295, 0.38])
      circle(24, (x, z, a) => {
        const r = skin(0, h + d);
        m.ell(p.beige, r * x * 1.028, h + d, r * z, 0.022, 0.042, 0.012, 0.07, a, -0.361, 7);
      });
  return m;
}
function ram(light: boolean) {
  const m = model();
  body(m, p.paper, [0, 0.804, -0.186], [0.846, 0.647, 0.709], 0.707);
  for (const s of sides)
    for (const t of sides) {
      m.part(t > 0 ? 12 : 11);
      body(m, p.slate, [s * 0.578, 0.245, t * 0.387], [0.157, 0.264, 0.16], 0.532);
      m.ell(p.ink, s * 0.578, 0.101, t * 0.387 + 0.023, 0.172, 0.107, 0.183);
      m.part(0);
    }
  circle(12, (x, z, _, i) =>
    body(m, i % 3 ? p.cloud : p.paper, [x * 0.693, 0.774, z * 0.638 - 0.148], [0.324, 0.374, 0.32], 0.621),
  );
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      m.ell(
        light ? p.white : p.paper,
        s * 0.606,
        0.595 + 0.213 * i,
        0.438,
        0.362,
        0.206,
        0.215,
        0,
        0,
        s * 0.421,
      );
    const horn = Array.from({ length: 28 }, (_, i): Vec => {
      const a = -1.36 + i * 0.269,
        r = 0.441 - 0.0119 * i;
      return [s * (0.665 + Math.sin(a) * r), 1.345 + Math.cos(a) * r, 0.274 + 0.011 * i];
    });
    pipe(m, light ? p.gold : p.gray, horn, 0.14, 0.04);
    if (light)
      for (const i of [0, 1, 2])
        m.rod(
          p.cream,
          [s * 0.629, 0.789, -0.41],
          [s * (0.924 + i * 0.128), 1.13 + i * 0.159, -0.371],
          0.104,
          0.005,
          5,
        );
  }
  const skin = body(m, p.slate, [0, 1.087, 0.546], [0.454, 0.55, 0.407], 0.78);
  eyes(m, skin, 1.164, 0.193, 0.895, light ? p.gold : p.white);
  m.ell(p.gray, 0, 0.911, 0.886, 0.312, 0.214, 0.177);
  for (const s of sides) m.ell(p.ink, s * 0.112, 0.91, 1.05, 0.048, 0.036, 0.024);
  for (let i = -2; i <= 2; i++) m.ell(p.white, i * 0.178, 1.514, 0.512, 0.167, 0.171, 0.249);
  crown(m, 1.676, 0.444);
  return m;
}
export const fukuoka = {
  'fukuoka-barikatan': () => ramen(false),
  'fukuoka-kaedama-oh': () => ramen(true),
  'fukuoka-stroberion': berryLion,
  'fukuoka-donkomaru': () => punt(false),
  'fukuoka-suigo-maru': () => punt(true),
  'fukuoka-tobikanna': () => pottery(false),
  'fukuoka-rokuro-kanna': () => pottery(true),
  'fukuoka-boss-hiraodaio': () => ram(false),
  'fukuoka-boss-hiraodaio.p0': () => ram(true),
};
