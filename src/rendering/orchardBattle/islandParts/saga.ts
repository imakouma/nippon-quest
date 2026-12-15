import {
  p,
  model,
  body,
  boots,
  head,
  eyes,
  crown,
  band,
  ring,
  shape,
  leaf,
  pipe,
  sides,
  circle,
  blossom,
  flare,
  steam,
} from './parts';

function mudskipper(big: boolean) {
  const m = model();
  m.ell(p.brown, 0, 0.104, 0.04, 0.892, 0.139, 0.598);
  m.ell(p.slate, 0, 0.654, -0.142, 0.736, 0.501, 0.858);
  m.ell(p.silver, 0, 0.447, 0.207, 0.711, 0.288, 0.548);
  m.ell(p.ink, 0, 0.661, 0.705, 0.517, 0.062, 0.041);
  if (big) m.ell(p.white, 0, 0.663, 0.722, 0.467, 0.029, 0.039);
  for (const s of sides) {
    const x = s * 0.255;
    m.ell(p.slate, x, 1.053, 0.182, 0.228, 0.264, 0.234);
    m.ell(p.white, x, 1.081, 0.312, 0.162, 0.195, 0.141);
    m.ell(big ? p.azure : p.ink, x - 0.018 * s, 1.049, 0.431, 0.087, 0.135, 0.056);
    m.ell(p.white, x - 0.042 * s, 1.101, 0.483, 0.027, 0.037, 0.023);
    if (big) m.rod(p.night, [x - 0.147 * s, 1.161, 0.438], [x + 0.179 * s, 1.298, 0.381], 0.047, 0.029);
    m.ell(
      p.azure,
      s * 0.668,
      0.463,
      0.097,
      big ? 0.281 : 0.191,
      0.155,
      0.311,
      0,
      0,
      big ? 0.699 * s : -0.702 * s,
    );
    for (let i = 0; i < 4; i++)
      m.ell(p.sky, s * (0.513 + 0.053 * i), 0.737 + 0.058 * i, 0.58 - 0.12 * i, 0.047, 0.047, 0.042);
    m.ell(p.blue, s * 0.183, 0.625, -1.01, 0.264, 0.124, 0.292, 0, -s * 0.444, 0);
  }
  if (big)
    for (let i = 0; i < 5; i++)
      m.rod(
        i % 2 ? p.blue : p.azure,
        [0, 0.844, 0.105 - 0.21 * i],
        [0, 1.541 - 0.071 * i, -0.227 - 0.214 * i],
        0.172,
        0.023,
        6,
      );
  return m;
}
function tea(sprig: boolean) {
  const m = model();
  if (sprig) {
    shape(m, p.paper, [
      [0, 0.02, 0, 0.288],
      [0, 0.141, 0, 0.518],
      [0, 0.429, 0, 0.678],
      [0, 0.59, 0, 0.708],
      [0, 0.605, 0, 0.006],
    ]);
    band(m, p.green, 0.402, 0.679, 0.679, 0.044);
    m.ell(p.leaf, 0, 0.625, 0, 0.712, 0.062, 0.712);
    head(m, p.sprout, [0, 1.045, 0], [0.294, 0.671, 0.244], false, 1.211, 0.114, 0.621);
    for (const s of sides) leaf(m, p.leaf, [s * 0.218, 0.875, 0], [s * 0.773, 1.487, 0.062], 0.181);
  } else {
    boots(m, p.green, 0.28, 0.85);
    head(m, p.leaf, [0, 0.773, 0], [0.714, 0.593, 0.671], false, 0.83, 0.231, 0.895);
    for (const s of sides)
      for (let i = 0; i < 4; i++)
        leaf(
          m,
          i % 2 ? p.green : p.leaf,
          [s * 0.437, 0.489, -0.484 + 0.117 * i],
          [s * (0.545 + 0.054 * i), 1.283 - i * 0.117, -0.172 + 0.165 * i],
          0.191,
        );
  }
  for (const s of sides)
    leaf(
      m,
      p.green,
      [0, sprig ? 1.536 : 1.256, 0],
      [s * (sprig ? 0.219 : 0.375), sprig ? 1.701 : 1.526, -0.09],
      0.133,
    );
  m.ell(p.lime, 0, sprig ? 1.62 : 1.456, 0, 0.097, 0.179, 0.071);
  return m;
}
function jar() {
  const m = model();
  const skin = head(m, p.white, [0, 0.722, 0], [0.739, 0.667, 0.684], true, 0.743, 0.24, 0.919);
  m.rod(p.blue, [0, 0.015, 0], [0, 0.168, 0], 0.346, 0.443);
  m.rod(p.red, [0, 1.197, 0], [0, 1.355, 0], 0.495, 0.384);
  m.rod(p.gold, [0, 1.347, 0], [0, 1.509, 0], 0.412, 0.1);
  m.ell(p.ochre, 0, 1.544, 0, 0.099, 0.073, 0.098);
  for (const y of [0.339, 0.422, 1.037, 1.119])
    band(m, y > 0.6 ? p.red : p.blue, y, skin(0, y) * 1.08, skin(0, y), 0.026);
  for (const s of sides) ring(m, p.ochre, 0.723 * s, 0.83, 0.019, 0.18, 0.233, 0.052);
  circle(12, (x, z, _, i) => {
    if (Math.abs(z) < 0.866) blossom(m, 0.735 * x, 0.777, 0.681 * z, 0.133, i % 2 ? p.apricot : p.red);
  });
  band(m, p.gold, 1.734, 0.492, 0.492, 0.037);
  return m;
}
function gate(tall: boolean) {
  const m = model();
  for (const s of sides) {
    body(m, p.brick, [s * 0.593, 0.411, 0], [0.139, 0.407, 0.314], 0.288);
    body(m, p.slate, [s * 0.593, 0.071, 0], [0.152, 0.074, 0.326], 0.244);
  }
  for (let i = 0; i < (tall ? 2 : 1); i++) {
    const y = 0.792 + i * 0.505,
      w = 0.717 - i * 0.186;
    body(m, p.vermilion, [0, y, 0], [w, 0.254, 0.328], 0.238);
    if (!i) head(m, p.white, [0, y, 0.314], [0.604, 0.18, 0.092], tall, y + 0.028, 0.249, 0.674, 0.292);
    else band(m, p.gold, y, w, 0.361, 0.038);
    body(m, p.night, [0, y + 0.219, 0], [w + 0.146, 0.084, 0.485], 0.281);
    m.rod(p.slate, [0, y + 0.241, 0], [0, y + 0.506, 0], w + 0.114, w * 0.423, 4);
    for (const s of sides)
      pipe(
        m,
        p.night,
        [
          [0, y + 0.406, 0.009],
          [s * w * 0.744, y + 0.347, 0],
          [s * w * 1.205, y + 0.441, 0],
        ],
        0.099,
        0.021,
      );
  }
  for (const s of sides) {
    const x = s * (tall ? 0.399 : 0.537),
      y = tall ? 1.625 : 1.173;
    if (tall) flare(m, x, y, 0, 0.458);
    else steam(m, x, y, 0, 0.585);
  }
  return m;
}
function lion(fire: boolean) {
  const m = model();
  body(m, p.brown, [0, 0.361, -0.084], [0.861, 0.127, 0.583], 0.27);
  for (const s of sides)
    for (const t of sides) {
      const x = s * 0.785,
        z = 0.406 * t;
      m.rod(p.bark, [x - s * 0.111, 0.232, z], [x + s * 0.111, 0.232, z], 0.241);
      m.rod(p.tan, [x, 0.232, z], [x + s * 0.12, 0.232, z], 0.191);
      m.ell(p.gold, x + s * 0.128, 0.232, z, 0.029, 0.074, 0.074);
    }
  circle(14, (x, y, _, i) => {
    m.ell(p.night, 0.825 * x, 1.059 + 0.601 * y, -0.216, 0.233, 0.229, 0.333);
    if (Math.abs(x) > 0.55) ring(m, p.ochre, 0.853 * x, 1.06 + 0.591 * y, 0.107, 0.101, 0.107, 0.022);
    if (fire && y > 0.35) flare(m, x * 0.814, 1.057 + 0.692 * y, -0.264, 0.519 + (i % 2) * 0.156);
  });
  const skin = body(m, fire ? p.vermilion : p.red, [0, 1.082, 0.058], [0.812, 0.642, 0.559], 0.62);
  eyes(m, skin, 1.232, 0.377, 1.19, fire ? p.white : p.gold);
  m.ell(p.brick, 0, 0.854, 0.592, 0.636, 0.216, 0.115);
  m.ell(p.ink, 0, 0.878, 0.635, 0.561, 0.148, 0.122);
  m.ell(p.red, 0, 0.801, 0.718, 0.394, 0.066, 0.061);
  m.ell(p.red, 0, 1.104, 0.592, 0.203, 0.098, 0.103);
  for (const s of sides) {
    m.ell(p.night, s * 0.097, 1.114, 0.684, 0.05, 0.031, 0.025);
    m.rod(p.cream, [s * 0.447, 0.96, 0.732], [s * 0.425, 0.844, 0.765], 0.058, 0.003);
    pipe(
      m,
      p.gold,
      [
        [s * 0.147, 1.311, 0.625],
        [s * 0.492, 1.465, 0.508],
        [s * 0.754, 1.628, 0.37],
        [s * 0.826, 1.771, 0.303],
      ],
      0.065,
      0.008,
    );
  }
  crown(m, 1.717);
  return m;
}
export const saga = {
  'saga-pyongoro': () => mudskipper(false),
  'saga-higata-taisho': () => mudskipper(true),
  'saga-chakoron': () => tea(false),
  'saga-chabashira': () => tea(true),
  'saga-kinran-tsubo': jar,
  'saga-yumonbou': () => gate(false),
  'saga-yumon-douji': () => gate(true),
  'saga-boss-akajishi-oh': () => lion(false),
  'saga-boss-akajishi-oh.p0': () => lion(true),
};
