import { sculpt, p, sides, tau, sin, cos, sprout } from '../centralParts/parts';
import { shape } from '../heroShape';
import { crystal, wing } from './parts';

function grain(armored: boolean) {
  const { m, head, ell, rod, band, feet, block } = sculpt();
  feet(p.brown, 0.32);
  head(p.paper, 0, 0.83, 0, armored ? 0.66 : 0.54, 0.729, 0.536, armored, 0.042, 0.96);
  for (const s of sides) {
    m.part(13);
    ell(p.paper, s * (armored ? 0.643 : 0.509), 0.705, 0.031, 0.154, 0.099, 0.121, 0, 0, s * 0.18);
    m.part(0);
    if (!armored && s < 0) {
      sprout(m, 0, 1.45, 0, -0.88);
      continue;
    }
    shape(
      m,
      p.green,
      [
        [0, 1.45, 0, 0.046],
        [s * 0.07, 1.7, 0, 0.038],
        [s * 0.29, 1.831, -0.02, 0.036],
        [s * 0.49, 1.79, 0, 0.032],
        [s * 0.65, 1.56, 0, 0.023],
        [s * 0.71, 1.24, 0, 0.008],
      ],
      true,
    );
    for (let j = 0; j < 6; j++) {
      const a = 0.21 + j * 0.267;
      for (const dir of sides)
        ell(
          j % 2 ? p.gold : p.orange,
          s * (0.305 + 0.397 * sin(a) + dir * 0.06),
          1.206 + 0.558 * cos(a),
          0.043 * dir,
          0.067,
          0.115,
          0.065,
          0,
          0,
          0.44 * dir,
        );
    }
  }
  if (armored) {
    band(p.tan, 0.499, 0.608, 0.118);
    for (let i = 0; i < 30; i++)
      ell(
        p.sand,
        0.61 * sin((i * tau) / 30),
        0.498,
        0.606 * cos((i * tau) / 30),
        0.049,
        0.076,
        0.049,
        0,
        0,
        -0.24,
        8,
      );
    m.part(14);
    block(p.sand, -0.61, 0.52, 0.488, 0.393, 0.266, 0.216, 0.81);
    for (let j = -1; j <= 1; j++) block(p.brown, -0.61 + 0.232 * j, 0.52, 0.491, 0.035, 0.274, 0.219, 0.76);
    m.part(0);
    rod(p.green, [0, 1.4, 0], [0, 1.69, 0], 0.089, 0.04);
  }
  return m;
}
function jade(golem: boolean) {
  const { m, head, block, feet, ell, gem, rod } = sculpt();
  feet(golem ? p.slate : p.brown, 0.409, 1.15);
  if (golem) {
    head(p.silver, 0, 1.147, 0, 0.686, 0.585, 0.48, true, 0.022, 1, 0.5);
    block(p.gray, 0, 0.532, 0, 0.574, 0.349, 0.44, 0.477);
    gem(0, 0.536, 0.541, 0.28, p.leaf);
    for (const s of sides) {
      m.part(13);
      block(p.gray, s * 0.774, 1.099, 0, 0.224, 0.28, 0.312);
      block(p.slate, s * 0.832, 0.674, 0.077, 0.204, 0.254, 0.273);
      crystal(m, [s * 0.752, 1.262, 0], [s * 0.851, 1.65, 0], 0.123, p.green, p.lime);
      m.part(0);
    }
    for (let j = -2; j <= 2; j++)
      crystal(
        m,
        [j * 0.162, 1.448, -0.19],
        [j * 0.284, 2.27 - 0.23 * Math.abs(j), -0.308],
        0.187,
        p.leaf,
        p.lime,
      );
  } else {
    const skin = head(p.leaf, 0, 0.852, 0, 0.735, 0.699, 0.569, false, 0, 1, 0.549);
    ell(p.lime, 0, 1.456, -0.058, 0.502, 0.135, 0.377);
    for (const s of sides) {
      const x = s * 0.548;
      rod(p.sprout, [x, 0.95, skin(x, 0.95)], [x * 0.66, 1.377, skin(x * 0.66, 1.377)], 0.056, 0.022);
      for (let i = 0; i < 3; i++)
        ell(p.green, s * 0.272, 0.559 + i * 0.25, -0.522, 0.195, 0.042, 0.05, 0, 0, 0.36 * s);
    }
  }
  return m;
}
function ibis(adult: boolean) {
  const { m, head, ell, feet } = sculpt();
  feet(p.berry, 0.253, 0.86);
  const y = adult ? 1.31 : 0.951;
  ell(p.white, 0, adult ? 0.688 : 0.648, -0.051, 0.571, adult ? 0.61 : 0.519, 0.558);
  ell(p.paper, 0, y, 0.072, 0.516, 0.486, 0.501);
  head(p.red, 0, y, 0.398, 0.409, 0.296, 0.251, adult, 0, 0.825);
  shape(
    m,
    p.night,
    [
      [0, y - 0.079, 0.597, 0.122],
      [0, y - 0.16, 0.746, 0.103],
      [0, y - 0.244, 0.831, 0.082],
      [0, y - 0.38, 0.861, 0.046],
    ],
    true,
  );
  ell(p.berry, 0, y - 0.407, 0.865, 0.047, 0.068, 0.049);
  for (const s of sides) {
    if (adult) wing(m, s, [s * 0.381, 0.725, -0.04], 0.819, p.blush, p.vermilion);
    else ell(p.blush, s * 0.511, 0.724, -0.09, 0.153, 0.352, 0.244, 0.068, 0, -0.466 * s);
    ell(p.white, s * 0.192, y + 0.385, -0.16, 0.085, 0.14, adult ? 0.559 : 0.288, 0.299, -0.324 * s);
    m.part(15);
    ell(p.blush, s * 0.148, 0.595, -0.573, 0.151, 0.084, 0.318, -0.355, -0.223 * s);
    m.part(0);
  }
  return m;
}
function salmon(north: boolean) {
  const { m, head, ell, band, loop, rod, surf } = sculpt();
  if (north) surf(0.773);
  head(p.vermilion, 0, 0.937, 0, 0.592, 0.673, 0.483, north, 0.042, 0.946);
  ell(p.beige, 0, 0.591, 0.308, 0.446, 0.181, 0.168);
  ell(p.navy, 0, 1.326, 0, 0.601, 0.413, 0.516);
  for (const s of sides) {
    m.part(5);
    ell(p.red, 0.583 * s, 0.677, -0.016, 0.159, 0.298, 0.134, 0, 0, 0.772 * s);
    m.part(11);
    ell(p.vermilion, 0.198 * s, 0.213, 0, 0.152, 0.34, 0.145, 0, 0, s * 0.889);
    m.part(0);
    for (let i = 0; i < 4; i++)
      ell(p.brick, s * (0.175 + i * 0.066), 0.49 + i * 0.204, -0.372, 0.059, 0.083, 0.049);
    if (north) {
      m.part(5);
      for (let j = 0; j < 3; j++)
        rod(
          p.ice,
          [s * 0.58, 0.45 + j * 0.13, -0.075],
          [s * (0.85 + 0.056 * j), 0.55 + j * 0.127, -0.104],
          0.04,
          0.006,
        );
      m.part(0);
    }
  }
  if (north) ell(p.blue, 0, 1.451, -0.315, 0.133, 0.43, 0.287, -0.583);
  else {
    band(p.tan, 1.721, 0.186, 0.091);
    loop(p.sand, 0, 1.834, 0, 0.113, 0.154, 0.032, true);
  }
  return m;
}
function fireworks() {
  const { m, head, ell, rod, crown, band, feet, flame } = sculpt();
  feet(p.night);
  head(p.vermilion, 0, 0.821, 0, 0.772, 0.747, 0.737, true, 0.084, 1.28);
  band(p.berry, 0.534, 0.745, 0.096);
  band(p.gold, 0.583, 0.749, 0.033);
  crown(1.552, 1.15);
  for (const s of sides) {
    ell(p.night, s * 0.765, 1.062, 0.017, 0.182, 0.174, 0.176);
    rod(p.night, [s * 0.45, 1.403, 0], [s * 0.654, 1.756, 0], 0.049);
    flame(s * 0.654, 1.732, 0, 0.078);
  }
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18,
      x = sin(a),
      y = cos(a);
    const c = [p.gold, p.red, p.mint][j % 3]!;
    rod(c, [0.59 * x, 0.943 + 0.611 * y, -0.43], [0.98 * x, 0.943 + 0.869 * y, -0.528], 0.026, 0.01);
    ell(c, 1.076 * x, 0.943 + 0.929 * y, -0.537, 0.049, 0.049, 0.049);
  }
  return m;
}

function koi(ascended: boolean) {
  const { m, head, ell, rod, surf, crown } = sculpt();
  const fin = ascended ? p.gold : p.sky;
  surf(0.968);
  shape(
    m,
    p.white,
    [
      [0, 1.138, 0.4, 0.418],
      [0.2, 1.021, 0.097, 0.481],
      [0.397, 0.746, -0.266, 0.38],
      [0.381, 0.548, -0.578, 0.204],
      [0.106, 0.503, -0.839, 0.116],
      [-0.24, 0.611, -0.844, 0.127],
    ],
    true,
  );
  head(p.paper, 0, 1.148, 0.495, 0.488, 0.474, 0.428, true, 0.018, 1.031);
  ell(p.red, 0, 1.466, 0.641, 0.328, 0.165, 0.277);
  ell(p.vermilion, 0.415, 0.841, -0.14, 0.386, 0.257, 0.324);
  crown(1.618, 0.978, 0.516);
  for (const s of sides) {
    m.part(15);
    ell(fin, -0.464, 0.643 + s * 0.203, -0.812, 0.409, 0.185, 0.089, 0, 0, -s * 0.612);
    m.part(5);
    for (let j = 0; j < 3; j++)
      ell(
        fin,
        s * (0.547 + j * 0.069),
        0.751 + j * 0.133,
        0.23 - j * 0.107,
        0.41,
        0.11,
        0.089,
        0,
        0,
        s * (0.397 + j * 0.13),
      );
    m.part(0);
    shape(
      m,
      p.gold,
      [
        [s * 0.093, 1.001, 0.896, 0.037],
        [s * 0.374, 1.063, 0.953, 0.036],
        [s * 0.617, 0.931, 0.882, 0.027],
        [s * (ascended ? 0.97 : 0.683), ascended ? 1.19 : 0.82, 0.644, 0.008],
      ],
      true,
    );
    if (ascended) crystal(m, [s * 0.228, 1.441, 0.462], [s * 0.508, 1.926, 0.18], 0.095, p.orange, p.cream);
  }
  for (let i = 0; i < 5; i++)
    rod(
      fin,
      [0.28, 1.297 - i * 0.125, 0.059 - i * 0.135],
      [0.359, 1.664 - i * 0.133, -0.194 - i * 0.144],
      0.129,
      0.006,
    );
  return m;
}
export const niigata = {
  'niigata-inahon': () => grain(false),
  'niigata-minori-maru': () => grain(true),
  'niigata-hisui-koro': () => jade(false),
  'niigata-hisui-goro': () => jade(true),
  'niigata-kotoki': () => ibis(false),
  'niigata-akebono-toki': () => ibis(true),
  'niigata-shiobikin': () => salmon(false),
  'niigata-kitakaze-zake': () => salmon(true),
  'niigata-midboss-sanjaku-don': fireworks,
  'niigata-boss-shinanogawa-no-nushi': () => koi(false),
  'niigata-boss-shinanogawa-no-nushi.p0': () => koi(true),
};
