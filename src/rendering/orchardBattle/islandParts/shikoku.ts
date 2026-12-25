import {
  p,
  sides,
  body,
  head,
  eyes,
  shape,
  circle,
  band,
  ring,
  pipe,
  leaf,
  boots,
  crown,
  flare,
  model,
  type Vec,
} from './parts';

function iyokan() {
  const m = model();
  boots(m, p.amber, 0.3, 0.92);
  head(m, p.orange, [0, 0.83, 0], [0.724, 0.67, 0.68], true, 0.836, 0.235, 1.1);
  m.ell(p.amber, 0, 1.225, 0, 0.686, 0.353, 0.641);
  band(m, p.gold, 1.226, 0.674, 0.63, 0.042);
  m.rod(p.green, [0, 1.49, 0], [0, 1.67, 0.05], 0.066, 0.043);
  for (const s of sides) {
    leaf(m, p.green, [s * 0.04, 1.55, 0.04], [s * 0.44, 1.785, 0.02], 0.155);
    m.ell(p.orange, s * 0.623, 0.62, 0.158, 0.18, 0.208, 0.182);
    leaf(m, p.leaf, [s * 0.565, 1.178, 0.069], [s * 0.934, 1.313, -0.01], 0.143);
  }
  body(m, p.forest, [-0.658, 0.637, 0.317], [0.311, 0.384, 0.127], 0.66);
  leaf(m, p.leaf, [-0.64, 0.284, 0.44], [-0.732, 1.037, 0.493], 0.316);
  for (let i = 0; i < 3; i++)
    for (const s of sides)
      m.rod(p.lime, [-0.671, 0.432 + i * 0.135, 0.52], [-0.67 + s * 0.172, 0.557 + i * 0.128, 0.507], 0.014);
  return m;
}
function towel(flying: boolean) {
  const m = model(),
    w = flying ? 0.67 : 0.605,
    h = flying ? 0.584 : 0.695;
  const skin = head(m, p.white, [0, 0.992, 0], [w, h, 0.405], flying, 1.056, 0.213, 0.923, 0.384);
  for (const s of sides) {
    for (const k of [0, 1]) {
      const x = s * (k ? 1.195 : 0.836);
      const y = flying ? 0.999 + k * 0.317 : 1.113;
      if (k && !flying) continue;
      shape(
        m,
        p.paper,
        [
          [s * (w - 0.108), 0.735, -0.008, 0.167, 0.245],
          [s * 0.675, 1.006, 0.034, 0.26, 0.225],
          [x, y + 0.167, -0.014, 0.162, 0.125],
          [x + s * 0.081, y + 0.279, -0.13, 0.009],
        ],
        true,
        16,
      );
      if (flying)
        for (const d of [0, 0.084])
          pipe(
            m,
            p.aqua,
            [
              [s * 0.565, 1 + d, 0.241],
              [s * 0.861, 1.121 + d, 0.227],
              [s * 1.14, 1.335 + d, 0.153],
            ],
            0.026,
          );
    }
  }
  for (const y of [0.635, 0.715])
    for (const side of sides) {
      const row: Vec[] = Array.from({ length: 18 }, (_, i) => {
        const x = w * (i / 17 - 0.5) * 1.926;
        return [x, y, side * (skin(x, y) + 0.009)];
      });
      pipe(m, p.teal, row, 0.027);
    }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.13;
    const y = 1 - h + 0.076 * Math.sin(i * 1.6);
    m.ell(p.paper, x, y, 0.08, 0.089, 0.148, 0.279, 0, 0, x * 0.16);
    for (const k of [-0.033, 0.033])
      pipe(
        m,
        p.cloud,
        [
          [x + k, y - 0.055, 0.112],
          [x + k + 0.029, y - 0.15, 0.086],
          [x + k + 0.05, y - 0.254, 0.031],
        ],
        0.023,
        0.012,
      );
  }
  for (const s of sides) ring(m, p.aqua, s * (flying ? 0.985 : 0.795), 0.41, 0.077, 0.089, 0.101, 0.016);
  return m;
}
function fish(large: boolean) {
  const m = model();
  const skin = head(
    m,
    p.tan,
    [0, 0.853, 0],
    [large ? 0.816 : 0.682, 0.616, 0.537],
    large,
    0.859,
    0.24,
    1.03,
    0.75,
  );
  for (const s of sides) {
    m.ell(
      p.azure,
      s * (large ? 0.776 : 0.64),
      0.705,
      0.064,
      0.314,
      0.191,
      0.159,
      0,
      0,
      s * (large ? 0.577 : 0.269),
    );
    for (const i of [-1, 0, 1])
      m.ell(
        p.sky,
        s * (large ? 0.94 : 0.796),
        0.72 + i * 0.075,
        0.181,
        0.15,
        0.035,
        0.038,
        0,
        0,
        s * (0.223 + i * 0.243),
      );
    m.ell(
      p.azure,
      s * (large ? 0.409 : 0.278),
      0.879,
      -0.657,
      large ? 0.449 : 0.32,
      0.207,
      0.192,
      0,
      -s * 0.27,
      s * 0.64,
    );
  }
  for (const k of [-1, 1]) {
    m.ell(p.blue, 0, 0.851 + k * 0.555, -0.031, 0.508, 0.119, 0.288);
    for (let i = -3; i <= 3; i++)
      m.ell(
        p.azure,
        i * 0.13,
        0.85 + k * (0.59 + (large ? 0.092 : 0.017)),
        -0.05,
        0.084,
        (large ? 0.205 : 0.117) - Math.abs(i) * 0.012,
        0.139,
        0,
        0,
        -0.295,
      );
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      x = 0.622 * Math.sin(a),
      y = 0.85 + 0.435 * Math.cos(a * 2.56);
    if (Math.abs(y - 0.847) < 0.195 && Math.abs(x) < 0.427) continue;
    m.ell(i % 2 ? p.sand : p.brown, x, y, skin(x, y), 0.026, 0.022, 0.012, 0, 0, a, 7);
  }
  return m;
}
function ishizuchi(lit: boolean) {
  const m = model(),
    c = lit ? p.red : p.sand;
  body(m, p.brown, [0, 0.848, 0], [0.666, 0.654, 0.47], 0.588);
  const skin = body(m, p.tan, [0, 1.434, 0.062], [0.557, 0.488, 0.456], 0.523);
  eyes(m, skin, 1.442, 0.238, 0.94, p.gold);
  m.rod(p.bark, [-0.275, 1.237, 0.508], [0.275, 1.237, 0.508], 0.033);
  for (const s of sides) {
    body(m, p.brown, [s * 0.355, 0.189, 0.029], [0.287, 0.239, 0.374], 0.415);
    body(m, p.tan, [s * 0.763, 0.975, 0], [0.335, 0.33, 0.382], 0.446);
    body(m, p.tan, [s * 0.856, 0.545, 0.101], [0.234, 0.304, 0.301], 0.437);
    for (let k = -1; k <= 1; k++) m.ell(p.brown, s * 0.849 + 0.115 * k, 0.391, 0.326, 0.074, 0.128, 0.1);
    shape(
      m,
      p.bark,
      [
        [s * 0.333, 1.679, 0, 0.176],
        [s * 0.499, 1.858, 0, 0.118],
        [s * 0.524, 2.057, -0.1, 0.006],
      ],
      true,
      8,
    );
    pipe(
      m,
      c,
      [
        [s * 0.576, 1.025, 0.391],
        [s * 0.362, 0.887, 0.473],
        [s * 0.408, 0.767, 0.475],
        [s * 0.136, 0.525, 0.47],
      ],
      0.025,
    );
    for (let i = 0; i < 4; i++)
      ring(m, p.slate, s * (i + 0.49) * 0.14, 0.985 + i * i * 0.018, 0.505, 0.078, 0.049, 0.019);
    if (lit) for (let i = -1; i <= 1; i++) flare(m, s * 0.79 + 0.15 * i, 1.192, -0.039, i ? 0.448 : 0.781);
  }
  crown(m, 1.896);
  return m;
}
function paperEagle(big: boolean) {
  const m = model();
  head(m, p.paper, [0, 1.081, 0], [0.438, 0.528, 0.389], big, 1.148, 0.165, 0.787);
  m.rod(p.apricot, [0, 1.056, 0.351], [0, 0.915, 0.638], 0.124, 0.005, 4);
  for (const s of sides) {
    const tip: Vec = [s * (big ? 1.311 : 0.944), big ? 1.532 : 1.205, -0.031],
      top: Vec = [s * 0.31, 1.035, 0.07],
      front: Vec = [s * 0.472, 0.717, 0.336],
      low: Vec = [0, 0.072, 0.019],
      back: Vec = [s * 0.389, 0.732, -0.34];
    m.face(p.white, top, front, tip);
    m.face(p.cloud, low, tip, front);
    m.face(p.paper, top, tip, back);
    m.face(p.silver, low, back, tip);
    m.face(p.paper, low, front, top);
    m.face(p.cloud, low, top, back);
    for (let k = 0; k < (big ? 3 : 2); k++)
      m.rod(
        p.paper,
        [s * 0.238, 0.724, -0.23],
        [s * (0.31 + k * 0.136), 0.16 + k * 0.068, -0.573],
        0.139,
        0.003,
        4,
      );
    if (big)
      pipe(
        m,
        p.aqua,
        [
          [s * 0.77, 0.462, -0.067],
          [s * 1.094, 0.661, 0.028],
          [s * 1.188, 0.785, 0.025],
          [s * 1.091, 0.854, 0.023],
        ],
        0.017,
      );
  }
  return m;
}
function whale(surge: boolean) {
  const m = model(),
    col = surge ? p.blue : p.navy;
  const skin = body(m, col, [0, 1, 0.02], [0.94, 0.889, 0.801], 0.877);
  const belly = body(m, p.sky, [0, 0.66, 0.073], [0.868, 0.573, 0.804], 0.87);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.115;
    pipe(
      m,
      p.blue,
      Array.from({ length: 9 }, (_, j): Vec => {
        const y = 0.4 + j * 0.057;
        return [x, y, belly(x, y) + 0.002];
      }),
      0.017,
    );
  }
  pipe(
    m,
    p.night,
    Array.from({ length: 19 }, (_, i): Vec => {
      const x = 0.087 * (i - 9);
      return [x, 0.873, belly(x, 0.873) + 0.011];
    }),
    0.03,
  );
  for (const s of sides) {
    m.ell(col, s * 0.933, 0.695, 0.013, 0.361, 0.158, 0.307, 0, 0, s * (surge ? 0.637 : -0.502));
    m.ell(col, s * 0.319, 0.865, -0.938, 0.436, 0.23, 0.227, 0.1, 0, s * 0.607);
    m.ell(p.white, s * 0.577, 1.06, skin(0.577, 1.06), 0.096, 0.102, 0.049);
    m.ell(p.ink, s * 0.566, 1.035, skin(0.566, 1.035) + 0.033, 0.052, 0.071, 0.023);
  }
  m.ell(p.azure, 0, 0.112, 0, 1.027, 0.145, 0.811);
  circle(12, (x, z, _, i) => {
    m.ell(p.sky, x * 0.946, 0.143, z * 0.739, 0.233, 0.122, 0.178);
    m.ell(p.ice, x * 0.939, 0.239, z * 0.742, 0.162, 0.091, 0.141);
    if (surge && i % 3 !== 0)
      m.ell(p.ice, x * 1.114, 0.48 + (i % 2) * 0.125, z * 0.752, 0.044, 0.088, 0.052, 0, 0, -0.4 * x);
  });
  crown(m, 1.865);
  return m;
}
export const shikoku = {
  'ehime-iyokan-musha': iyokan,
  'ehime-mofutaoru': () => towel(false),
  'ehime-soratobi-taoru': () => towel(true),
  'ehime-jakotengyo': () => fish(false),
  'ehime-jakotendai': () => fish(true),
  'ehime-boss-ishizuchi-ou': () => ishizuchi(false),
  'ehime-boss-ishizuchi-ou.p0': () => ishizuchi(true),
  'kochi-kamiwashi': () => paperEagle(false),
  'kochi-oowashigami': () => paperEagle(true),
  'kochi-boss-kuroshio-kujira': () => whale(false),
  'kochi-boss-kuroshio-kujira.p0': () => whale(true),
};
