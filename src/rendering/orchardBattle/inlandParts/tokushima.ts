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
  spiral,
  type Builders,
  PI,
  cos,
  sin,
} from './parts';

function sudachi() {
  const m = model();
  const skin = body(m, p.leaf, [0, 0.843, 0], [0.756, 0.674, 0.667], 0.754);
  face(m, skin, 0.782, 0.222, 0.99, 'stern');
  boots(m, p.green, 0.314, 0.966);
  m.rod(p.paper, [0, 1.055, 0], [0, 1.17, 0], 0.732, 0.696, 26);
  for (const s of sides) {
    sprout(m, s * 0.386, 1.373, 0, s * 0.982);
    m.ell(p.forest, s * 0.646, 0.648, -0.015, 0.208, 0.162, 0.184, 0, 0, -s * 0.651);
    m.ell(p.paper, 0.58 * s, 1.128, -0.464, 0.24, 0.078, 0.096, 0, 0, 0.405 * s);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    m.ell(p.lime, 0.588 * sin(a), 1.261, 0.503 * cos(a), 0.035, 0.024, 0.031);
  }
  return m;
}
function sweetPotato(grown: boolean) {
  const m = model(),
    w = grown ? 0.76 : 0.633;
  const skin = body(m, p.berry, [0, 0.777, 0], [w, 0.704, 0.618], 0.911);
  face(m, skin, 0.839, 0.222, 0.968, grown ? 'stern' : 'smile');
  boots(m, p.brick, 0.315, 0.851);
  shape(m, p.berry, [
    [0, 1.128, 0, 0.512],
    [0, 1.392, 0, 0.377],
    [0.041, 1.491, 0, 0.225],
    [0.071, 1.64, 0, 0.038],
  ]);
  for (const s of sides) {
    m.ell(p.berry, s * (w - 0.015), 0.682, 0, 0.143, 0.118, 0.115, 0, 0, -s * 0.288);
    for (let i = 0; i < 3; i++) {
      const x = (0.403 - 0.048 * i) * s,
        y = 0.653 - 0.154 * i;
      m.ell(p.sand, x, y, skin(x, y), 0.043, 0.023, 0.022, 0, 0, -s * 0.374);
    }
    if (grown) sprout(m, 0.045, 1.499, 0, s * 0.859);
  }
  if (grown) {
    band(m, p.sand, 0.519, 0.723, 0.572, 0.088);
    for (const s of sides) m.ell(p.cream, 0.409 * s, 0.485, 0.514, 0.06, 0.124, 0.036, 0, 0, s * 0.188);
  } else sprout(m, 0.037, 1.555, 0, 0.484);
  return m;
}
function glider(grown: boolean) {
  const m = model(),
    c = grown ? p.brown : p.tan;
  const skin = body(m, c, [0, 0.932, 0], [0.622, 0.484, 0.545], 0.771);
  face(m, skin, 1.003, 0.236, 1, grown ? 'stern' : 'smile');
  m.ell(c, 0, 0.531, -0.055, 0.587, 0.524, 0.552);
  m.ell(p.paper, 0, 0.474, 0.301, 0.489, 0.357, 0.312);
  for (const s of sides) {
    const x = (grown ? 1.039 : 0.845) * s;
    m.ell(c, s * 0.409, 1.363, -0.083, 0.142, 0.209, 0.127, 0, 0, -s * 0.438);
    m.ell(p.sand, s * 0.427, 1.404, 0.012, 0.081, 0.121, 0.056, 0, 0, -s * 0.438);
    m.part(5);
    shape(m, p.leaf, [
      [s * 0.37, 0.188, 0.053, 0.107, 0.153],
      [s * 0.604, 0.475, -0.127, 0.256, 0.234],
      [s * 0.696, 0.788, -0.193, 0.236, 0.173],
      [x, 1.086, -0.146, 0.079, 0.127],
    ]);
    m.ell(p.brown, x, 1.096, -0.114, 0.124, 0.115, 0.141);
    m.ell(p.mint, x, 1.081, -0.006, 0.129, 0.052, 0.067);
    m.part(11);
    m.ell(c, s * 0.284, 0.121, 0.09, 0.169, 0.103, 0.208);
    if (grown) {
      m.part(5);
      m.ell(p.lime, x * 0.84, 0.91, -0.041, 0.148, 0.042, 0.062, 0, 0, s * 0.61);
      m.part(0);
    }
  }
  m.part(15);
  shape(
    m,
    c,
    [
      [0, 0.194, -0.216, 0.173],
      [0.253, 0.166, -0.613, 0.199],
      [0.673, 0.338, -0.832, 0.251],
      [0.818, 0.696, -0.771, 0.193],
      [0.613, 0.863, -0.707, 0.025],
    ],
    true,
  );
  m.part(0);
  return m;
}
function turtle(grown: boolean) {
  const m = model();
  const skin = body(m, p.azure, [0, 0.619, 0.094], [0.723, 0.566, 0.687], 0.798);
  face(m, skin, 0.661, 0.22, 0.968, grown ? 'stern' : 'smile');
  const y = grown ? 1.149 : 1.066;
  body(m, p.sand, [0, y, -0.221], [0.718, grown ? 0.456 : 0.339, 0.693], 0.721);
  band(m, p.amber, y - 0.094, 0.714, 0.695, 0.044, 0, -0.221);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    m.ell(
      p.beige,
      0.403 * sin(a),
      y + (grown ? 0.336 : 0.226),
      -0.221 + 0.393 * cos(a),
      0.17,
      0.078,
      0.143,
      0,
      a,
    );
  }
  for (const s of sides) {
    for (const k of sides) {
      const x = s * (k < 0 ? 0.473 : 0.592);
      m.part(5);
      m.ell(p.blue, x, 0.201, 0.382 * k, 0.199, 0.14, 0.291, 0.163, s * 0.373, s * 0.453);
      m.ell(p.sky, x, 0.138, 0.412 * k, 0.199, 0.086, 0.274, 0.142, s * 0.373);
      m.part(0);
    }
    m.part(5);
    if (grown) m.ell(p.azure, s * 0.694, 0.534, 0.116, 0.237, 0.123, 0.192, 0, 0, s * 0.255);
    m.part(0);
  }
  return m;
}
function dancer(festival: boolean) {
  const m = model();
  for (const s of sides) {
    m.part(11);
    m.rod(p.navy, [s * 0.247, 0.757, 0], [s * 0.542, 0.424, -0.055], 0.203, 0.154);
    m.rod(p.white, [s * 0.542, 0.417, -0.055], [s * 0.673, 0.135, 0.074], 0.149, 0.115);
    m.ell(p.paper, s * 0.685, 0.102, 0.126, 0.158, 0.111, 0.228, 0.083, -s * 0.861);
    m.ell(p.navy, s * 0.702, 0.025, 0.106, 0.197, 0.049, 0.234, 0, -s * 0.889);
    m.part(13);
    m.rod(p.navy, [s * 0.328, 0.924, 0], [s * 0.743, 1.294, -0.094], 0.195, 0.17);
    m.rod(p.denim, [s * 0.738, 1.292, -0.091], [s * 0.812, 1.591, -0.016], 0.169, 0.213);
    m.ell(p.skinLight, s * 0.793, 1.624, -0.028, 0.156, 0.197, 0.119);
    m.part(0);
    if (festival) {
      glint(m, s * 0.969, 0.709, 0.252, 0.1);
      glint(m, s * 1.075, 1.602, 0.055, 0.088);
    }
  }
  body(m, p.navy, [0, 0.803, 0], [0.547, 0.339, 0.39], 0.557);
  for (const s of sides) m.ell(p.paper, s * 0.144, 0.912, 0.369, 0.077, 0.259, 0.047, 0, 0, -s * 0.669);
  band(m, p.red, 0.691, 0.534, 0.391, 0.049);
  const skin = body(m, p.skinLight, [0, 1.265, 0], [0.489, 0.434, 0.455], 0.642);
  face(m, skin, 1.286, 0.188, 0.894, festival ? 'smile' : 'calm');
  m.ell(p.hairBlack, 0, 1.512, -0.125, 0.565, 0.296, 0.477);
  m.rod(p.sand, [0, 1.521, 0], [0, 1.789, 0], 0.894, 0.228, 32);
  band(m, p.amber, 1.529, 0.872, 0.865, 0.037);
  for (let j = 0; j < 18; j++) {
    const a = (j * PI) / 9;
    m.rod(p.beige, [0.182 * sin(a), 1.791, 0.182 * cos(a)], [0.852 * sin(a), 1.536, 0.852 * cos(a)], 0.011);
  }
  crown(m, 1.784, 0.231);
  if (festival) spiral(m, p.mint, 0.046, 0.781, 0.279, 0.738, 0.024);
  return m;
}

export const tokushima: Builders = {
  'tokushima-sudachi-musha': sudachi,
  'tokushima-kintokin': () => sweetPotato(false),
  'tokushima-oo-kintoki': () => sweetPotato(true),
  'tokushima-kazura-musasabi': () => glider(false),
  'tokushima-sorawatari': () => glider(true),
  'tokushima-hamagamen': () => turtle(false),
  'tokushima-oogamedon': () => turtle(true),
  'tokushima-boss-awaodori-ou': () => dancer(false),
  'tokushima-boss-awaodori-ou.p0': () => dancer(true),
};
