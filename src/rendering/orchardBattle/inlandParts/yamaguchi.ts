import {
  body,
  boots,
  band,
  crown,
  face,
  glint,
  model,
  p,
  shape,
  sides,
  sprout,
  horn,
  type Builders,
  PI,
  cos,
  sin,
} from './parts';

function puffer() {
  const m = model();
  const skin = body(m, p.azure, [0, 0.788, 0], [0.746, 0.724, 0.716]);
  face(m, skin, 0.929, 0.258, 1.045, 'stern');
  m.ell(p.white, 0, 0.553, 0.014, 0.735, 0.561, 0.708);
  body(m, p.night, [0, 0.771, 0.709], [0.119, 0.085, 0.038], 0.641);
  m.ell(p.paper, -0.055, 0.778, 0.751, 0.041, 0.041, 0.014);
  m.ell(p.paper, 0.055, 0.778, 0.751, 0.041, 0.041, 0.014);
  for (let j = 0; j < 13; j++) {
    const a = (j * 2 * PI) / 13;
    m.ell(p.navy, 0.538 * sin(a), 1.274, 0.527 * cos(a), 0.043, 0.039, 0.043);
    m.rod(
      p.ice,
      [0.644 * sin(a), 0.365, 0.62 * cos(a)],
      [0.756 * sin(a), 0.282, 0.718 * cos(a)],
      0.048,
      0.006,
    );
  }
  for (const s of sides) {
    m.ell(p.blue, 0.719 * s, 0.761, 0, 0.233, 0.124, 0.215, 0, 0, -s * 0.288);
    m.ell(p.sky, 0, 0.745 + s * 0.158, -0.822, 0.113, 0.242, 0.287, -s * 0.422);
  }
  m.ell(p.sky, 0, 1.402, -0.149, 0.127, 0.267, 0.241);
  return m;
}

function kilnClimber(grown: boolean) {
  const m = model();
  boots(m, p.brown, 0.353, 0.919);
  const skin = body(m, p.tan, [0, 0.877, 0], grown ? [0.54, 0.543, 0.5] : [0.688, 0.671, 0.677], 0.59);
  const y = grown ? 1.188 : 1.334;
  m.rod(p.paper, [0, y - 0.053, 0], [0, y + 0.09, 0], grown ? 0.55 : 0.677, grown ? 0.523 : 0.621, 24);
  m.ell(p.lime, 0, y + 0.089, 0, grown ? 0.47 : 0.564, 0.065, grown ? 0.462 : 0.55);
  face(m, skin, grown ? 0.946 : 0.833, 0.231, 0.96, grown ? 'stern' : 'smile');
  for (const s of sides) {
    m.ell(p.tan, 0.659 * s, 0.627, 0, 0.219, 0.188, 0.272, 0, 0, grown ? 0.17 : -s * 0.463);
    m.ell(p.brown, 0.324 * s, 0.547, 0.49, 0.026, 0.021, 0.019);
  }
  if (grown) {
    body(m, p.tan, [0, 0.508, -0.151], [0.819, 0.351, 0.597], 0.478);
    body(m, p.bark, [0, 0.47, 0.473], [0.236, 0.166, 0.068], 0.285);
    body(m, p.orange, [0, 0.455, 0.55], [0.172, 0.098, 0.029], 0.344);
    for (let j = 0; j < 3; j++)
      m.rod(
        p.brown,
        [0, 0.209, -0.387 - j * 0.173],
        [0, 1.247 - j * 0.276, -0.387 - j * 0.173],
        0.211,
        0.17,
        12,
      );
  } else
    for (let j = -2; j <= 2; j++)
      m.ell(p.cream, 0.253 * j, 1.257, 0.597 * cos(j * 0.372), 0.056, 0.113, 0.052);
  return m;
}

function citrus(lord: boolean) {
  const m = model();
  const skin = body(m, p.orange, [0, 0.92, 0], [0.741, 0.71, 0.684]);
  face(m, skin, 0.925, 0.234, 1, 'stern');
  boots(m, p.navy, 0.361, 1.09);
  for (const s of sides) {
    sprout(m, 0, 1.552, 0, s * (lord ? 1.041 : 0.673));
    m.ell(p.navy, s * 0.451, 0.342, 0.231, 0.235, 0.49, 0.325, 0, 0, -s * 0.756);
    m.ell(p.denim, s * 0.572, 0.536, 0.013, 0.291, 0.198, 0.359, 0, 0, s * 0.421);
    if (lord) {
      body(m, p.brick, [s * 0.709, 0.622, 0.091], [0.195, 0.138, 0.329], 0.487);
      m.ell(p.gold, s * 0.717, 0.633, 0.412, 0.069, 0.068, 0.029);
    }
  }
  if (lord) {
    band(m, p.paper, 1.452, 0.504, 0.471, 0.041);
    m.ell(p.berry, 0.418, 1.443, -0.463, 0.142, 0.154, 0.188);
  }
  return m;
}

function bridgeBird(grown: boolean) {
  const m = model();
  const skin = body(m, p.white, [0, 0.795, 0], [0.592, 0.656, 0.551]);
  face(m, skin, 0.874, 0.207, 0.888, grown ? 'stern' : 'smile');
  m.rod(p.yellow, [0, 0.757, 0.486], [0, 0.685, 0.763], 0.111, 0.007, 6);
  for (const s of sides) {
    m.ell(p.yellow, s * 0.234, 0.145, 0.107, 0.116, 0.083, 0.179);
    m.ell(p.paper, s * 0.114, 0.484, -0.566, 0.17, 0.133, 0.313, 0.745, s * 0.443);
    const tip = grown ? 1.039 : 0.917;
    shape(
      m,
      p.paper,
      [
        [s * 0.378, 0.809, 0, 0.19, 0.36],
        [s * 0.681, 0.822, 0, 0.141, 0.335],
        [s * tip, 0.945, 0, 0.035, 0.146],
      ],
      true,
    );
    for (let j = 0; j < (grown ? 4 : 2); j++) {
      const x = s * (0.657 + j * 0.092);
      m.ell(
        j % 2 === 1 && grown ? p.aqua : p.white,
        x,
        0.834 + j * 0.025,
        -0.103,
        0.085,
        0.092,
        0.434,
        0,
        -s * 0.21,
      );
    }
    m.ell(p.mint, tip * s, 0.374, 0, 0.093, 0.042, 0.123, 0, 0, s * 0.38);
    m.ell(p.aqua, tip * s, 0.251, -0.087, 0.055, 0.061, 0.08);
  }
  return m;
}

function karst(fall: boolean) {
  const m = model();
  const trim = fall ? p.vermilion : p.leaf;
  boots(m, p.gray, 0.374, 1.517);
  const skin = body(m, p.silver, [0, 1.396, 0], [0.696, 0.447, 0.604], 0.281);
  face(m, skin, 1.394, 0.266, 1, 'stern');
  body(m, p.gray, [0, 0.796, 0], [0.596, 0.437, 0.465], 0.43);
  body(m, fall ? p.brick : p.night, [0, 0.771, 0.459], [0.283, 0.215, 0.054], 0.285);
  for (let i = 0; i < 3; i++) m.ell(p.gold, 0, 0.672 + i * 0.093, 0.529, 0.089, 0.024, 0.014);
  for (const s of sides) {
    body(m, p.slate, [s * 0.796, 0.816, 0], [0.262, 0.381, 0.392], 0.55);
    body(m, trim, [s * 0.788, 1.129, 0], [0.304, 0.116, 0.446], 0.348);
    for (let k = -1; k <= 1; k++)
      horn(m, s * (0.792 + 0.057 * k), 1.196, k * 0.24, s * (k ? 0.547 : 0.945), p.paper);
    m.ell(p.slate, s * 0.453, 1.726, -0.359, 0.149, 0.324, 0.244, 0, 0, -s * 0.44);
    if (fall) {
      glint(m, s * 0.89, 1.738, 0.073, 0.1);
      horn(m, s * 0.569, 1.509, 0, s * 1.23, p.vermilion);
    }
  }
  body(m, trim, [0, 1.799, 0], [0.673, 0.085, 0.558], 0.365);
  crown(m, 1.902, 0.291);
  return m;
}
export const yamaguchi: Builders = {
  'yamaguchi-kanmon-fuku': puffer,
  'yamaguchi-nanabaken': () => kilnClimber(false),
  'yamaguchi-noborigaman': () => kilnClimber(true),
  'yamaguchi-natsumikan-bushi': () => citrus(false),
  'yamaguchi-mikan-daimyo': () => citrus(true),
  'yamaguchi-hashiwatari': () => bridgeBird(false),
  'yamaguchi-oohashiwatari': () => bridgeBird(true),
  'yamaguchi-boss-akiyoshi-daiou': () => karst(false),
  'yamaguchi-boss-akiyoshi-daiou.p0': () => karst(true),
};
