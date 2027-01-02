import { p, model, body, boots, head, crown, band, shape, leaf, pipe, sides, flare, steam } from './parts';

function melon() {
  const m = model();
  boots(m, p.green, 0.352, 1.061);
  head(m, p.leaf, [0, 0.869, 0], [0.786, 0.702, 0.751], true, 0.909, 0.248, 1.05);
  shape(m, p.green, [
    [0, 1.13, 0, 0.759],
    [0, 1.287, 0, 0.688],
    [0, 1.553, 0, 0.437],
    [0, 1.667, 0, 0.026],
  ]);
  for (const s of sides) {
    m.ell(p.green, s * 0.728, 0.916, 0.097, 0.169, 0.32, 0.215, 0, 0, s * 0.071);
    leaf(m, p.green, [0, 1.589, 0], [s * 0.331, 1.826, -0.095], 0.162);
  }
  for (const [y, r, c] of [
    [1.204, 0.625, p.paper],
    [1.267, 0.58, p.red],
    [0.571, 0.548, p.paper],
    [0.564, 0.474, p.red],
  ] as const) {
    const z = (y > 1 ? 0.665 : 0.644) + (c === p.red ? 0.069 : 0);
    m.ell(c, 0, y, z, r, y > 1 ? 0.112 : 0.125, 0.126);
  }
  for (let i = -2; i <= 2; i++)
    for (const y of [0.574, 1.269])
      m.ell(p.ink, 0.159 * i, y, (y > 1 ? 0.866 : 0.841) - Math.abs(i) * 0.014, 0.019, 0.041, 0.016);
  m.ell(p.ink, 0.796, 0.807, 0.332, 0.084, 0.122, 0.081);
  return m;
}
function aso(big: boolean) {
  const m = model(),
    w = big ? 1.026 : 0.819;
  const skin = head(m, p.leaf, [0, 0.558, 0], [w * 0.775, 0.52, w * 0.694], big, 0.592, 0.254, 1.04, 0.59);
  shape(m, p.green, [
    [0, 0.065, 0, w, 0.741],
    [0, 0.204, 0, w * 0.947, 0.673],
    [0, 0.681, 0, 0.532, 0.428],
    [0, 0.926, 0, 0.402, 0.355],
  ]);
  for (const s of sides) {
    body(m, p.forest, [s * w * 0.623, 0.115, 0], [0.207, 0.128, 0.254], 0.537);
    m.ell(p.lime, s * w * 0.693, 0.292, 0.352, 0.173, 0.128, 0.145);
    if (big)
      m.rod(p.vermilion, [s * 0.28, 0.94, 0.329], [s * 0.399, 0.775, skin(0.4, 0.775) + 0.047], 0.041, 0.019);
  }
  for (let i = 0; i < (big ? 2 : 1); i++) {
    const y = 0.987 + 0.146 * i,
      r = 0.477 - 0.119 * i;
    m.rod(p.slate, [0, y - 0.087, 0], [0, y + 0.044, 0], r, r - 0.048, 15);
    band(m, p.night, y + 0.041, r - 0.065, r - 0.065, 0.052);
    m.ell(p.vermilion, 0, y + 0.052, 0, r - 0.107, 0.038, r - 0.107);
  }
  for (const i of [-1, 0, 1])
    flare(m, i * 0.163, big ? 1.112 : 1.024, 0, (i ? 0.473 : 0.737) * (big ? 1.184 : 0.788));
  steam(m, -0.293, 1.073, -0.182, big ? 1.157 : 0.73, p.cloud);
  if (big)
    for (let i = 0; i < 4; i++)
      m.ell(p.cloud, -0.392 + i * 0.121, 1.762 + 0.053 * i, -0.17, 0.149, 0.115, 0.127);
  return m;
}
function shrimp(big: boolean) {
  const m = model();
  for (let i = 0; i < 5; i++) {
    const a = i * 0.411;
    m.ell(
      i % 2 ? p.brick : p.vermilion,
      0,
      0.277 + 0.274 * a,
      -0.229 - 0.214 * i,
      0.307 - i * 0.026,
      0.181,
      0.191,
    );
    m.ell(p.beige, 0, 0.292 + 0.274 * a, -0.229 - 0.214 * i, 0.254 - i * 0.026, 0.191, 0.164);
  }
  for (let k = -1; k <= 1; k++)
    m.ell(p.vermilion, 0.19 * k, 0.979, -1.148, 0.137, 0.298, 0.101, -0.387, 0, -k * 0.55);
  head(m, p.cream, [0, 0.931, 0.064], [0.577, 0.654, 0.559], big, 1.03, 0.224, 0.937);
  for (let i = 0; i < 3; i++) {
    const y = 0.439 + i * 0.134,
      r = [0.403, 0.517, 0.575][i]!;
    band(m, p.vermilion, y, r, r * 0.973, 0.034, 0, 0.064);
  }
  m.ell(p.vermilion, 0, 1.471, 0.051, 0.389, 0.147, 0.395);
  for (const s of sides) {
    pipe(
      m,
      p.brick,
      [
        [s * 0.248, 1.512, 0.15],
        [0.515 * s, 1.772, 0.175],
        [s * (big ? 0.936 : 0.651), 1.883, 0.092],
        [s * (big ? 1.065 : 0.695), 1.862, -0.02],
      ],
      0.032,
      0.011,
    );
    for (let i = 0; i < 3; i++) {
      m.walkingLeg(i);
      pipe(
        m,
        p.azure,
        [
          [0.38 * s, 0.613, -0.132 * i],
          [s * 0.672, 0.288, -0.136 * i],
          [s * 0.752, 0.101, 0.071 - 0.131 * i],
        ],
        0.041,
        0.019,
      );
    }
    m.part(0);
    const h = big ? 0.964 : 0.542;
    m.rod(p.vermilion, [0.484 * s, 0.661, 0.045], [0.763 * s, h, 0.318], 0.087, 0.122);
    for (const k of sides)
      m.ell(
        p.red,
        s * (0.792 + k * 0.09),
        h + 0.101,
        0.346,
        0.114,
        big ? 0.227 : 0.128,
        0.137,
        0,
        0,
        -s * k * 0.287,
      );
  }
  for (let k = -1; k <= 1; k++)
    m.ell(p.vermilion, k * 0.232, 0.146, 0.048, 0.283, 0.135, 0.357, 0, k * 0.471);
  return m;
}
function mat(folded: boolean) {
  const m = model();
  boots(m, p.brown, 0.342, 0.917);
  for (let i = 0; i < (folded ? 3 : 1); i++) {
    const z = 0.12 - i * 0.198;
    body(m, p.brown, [0.079 * i, 0.881, z], [0.598, 0.715, 0.127], 0.171);
    body(m, p.lime, [0.079 * i, 0.881, z + 0.044], [0.493, 0.636, 0.121], 0.172);
  }
  for (let i = 0; i < 15; i++) {
    const y = 0.338 + i * 0.077;
    m.rod(i % 2 ? p.leaf : p.sprout, [-0.475, y, 0.287], [0.475, y, 0.287], 0.019);
  }
  for (const s of sides) {
    body(m, p.brown, [s * 0.576, 0.836, 0.057], [0.121, 0.162, 0.163], 0.536);
    m.ell(p.white, s * 0.208, 0.936, 0.31, 0.078, 0.103, 0.037);
    m.ell(p.ink, s * 0.199, 0.924, 0.338, 0.044, 0.072, 0.019);
    if (folded) m.rod(p.bark, [s * 0.094, 1.008, 0.349], [s * 0.302, 1.096, 0.339], 0.031, 0.018);
    else m.ell(p.blush, s * 0.319, 0.807, 0.311, 0.069, 0.033, 0.028);
    for (const y of [0.411, 1.369]) if (folded) body(m, p.gold, [0, y, 0.084], [0.659, 0.044, 0.243], 0.297);
  }
  pipe(
    m,
    p.bark,
    [
      [-0.091, 0.811, 0.32],
      [0, 0.772, 0.323],
      [0.091, 0.811, 0.32],
    ],
    0.022,
  );
  return m;
}
function castle(hot: boolean) {
  const m = model();
  for (let i = 0; i < 5; i++) {
    const w = 0.916 - i * 0.087,
      y = 0.107 + 0.176 * i;
    body(m, hot ? p.vermilion : p.night, [0, y, 0], [w, 0.123, w * 0.791], 0.282);
    for (let j = -2; j <= 2; j++) {
      const x = j * w * 0.392;
      body(m, (i + j) % 2 ? p.gray : p.slate, [x, y, 0.023], [w * 0.192, 0.082, w * 0.787], 0.184);
    }
  }
  head(m, p.paper, [0, 1.195, 0], [0.528, 0.374, 0.391], true, 1.237, 0.207, 0.849, 0.306);
  for (const h of [0.934, 1.464]) {
    body(m, p.night, [0, h, 0], [0.693, 0.083, 0.566], 0.282);
    m.rod(p.slate, [0, h + 0.02, 0], [0, h + 0.236, 0], 0.671, 0.265, 4);
  }
  for (const s of sides) {
    body(m, p.gray, [s * 0.851, 0.561, 0], [0.18, 0.312, 0.312], 0.386);
    m.rod(p.gold, [s * 0.511, 1.49, 0.149], [s * 0.641, 1.737, 0.163], 0.084, 0.009);
    if (hot) for (const k of [0, 1]) flare(m, s * (0.777 + 0.168 * k), 0.749, 0.109, 0.591 - 0.132 * k);
  }
  crown(m, 1.687);
  return m;
}
export const kumamoto = {
  'kumamoto-suikabuto': melon,
  'kumamoto-karuderan': () => aso(false),
  'kumamoto-dai-karudera': () => aso(true),
  'kumamoto-ebiguruma': () => shrimp(false),
  'kumamoto-ebi-musha': () => shrimp(true),
  'kumamoto-tatamin': () => mat(false),
  'kumamoto-oritatamin': () => mat(true),
  'kumamoto-boss-mushagaeshi': () => castle(false),
  'kumamoto-boss-mushagaeshi.p0': () => castle(true),
};
