import { sculpt, p, sides, blossom, cos, sin, tau } from './parts';

function oribe(armored: boolean) {
  const { m, head, ell, band, block, rod } = sculpt();
  band(p.brown, 0.136, 0.412, 0.14);
  const skin = head(p.beige, 0, 0.75, 0, 0.678, 0.632, 0.671, armored, -0.017, 0.925, 0.721);
  if (armored) {
    ell(p.green, 0, 1.157, 0, 0.782, 0.336, 0.751);
    band(p.brown, 1.454, 0.249, 0.162);
    band(p.brown, 0.362, 0.652, 0.208, 0.709);
    for (let j = 0; j < 13; j++)
      ell(p.beige, 0.71 * sin((j * tau) / 13), 0.354, 0.71 * cos((j * tau) / 13), 0.07, 0.069, 0.065);
    ell(p.green, -0.739, 0.642, 0.186, 0.236, 0.341, 0.127);
    blossom(m, -0.739, 0.642, 0.313, 0.151, p.cream);
  } else {
    band(p.green, 1.199, 0.706, 0.138, 0.736);
    band(p.brown, 1.268, 0.636, 0.021);
    for (let j = 0; j < 6; j++) {
      const x = -0.534 + 0.12 * j,
        y = 1.027 + j * 0.028;
      ell(p.green, x, y, skin(x, y) - 0.022, 0.135, 0.127, 0.072);
    }
    for (let j = 0; j < 3; j++) {
      block(p.brown, 0.19 + j * 0.071, 0.446, 0.636 - j * 0.023, 0.012, 0.107, 0.016);
      rod(p.brown, [0.149, 0.359 + j * 0.088, 0.615], [0.365, 0.359 + j * 0.088, 0.575], 0.013);
    }
    blossom(m, 0.48, 0.924, 0.523, 0.096, p.brown);
  }
  return m;
}
function cormorant(master: boolean) {
  const { m, ell, head, rod, band, flame, feet } = sculpt();
  feet(p.amber, 0.303, 0.734);
  ell(p.night, 0, 0.689, 0, 0.631, 0.49, 0.595);
  head(p.night, 0, 1.229, 0.112, 0.511, 0.478, 0.482, master, 0.021, 0.889);
  for (const s of sides) {
    m.part(5);
    ell(p.slate, s * 0.534, 0.797, 0.051, 0.172, 0.406, 0.261, 0, 0, s * (master && s === 1 ? 1.086 : 0.287));
    m.part(0);
    ell(p.white, s * 0.31, 1.114, 0.474, 0.141, 0.109, 0.102);
    m.part(15);
    ell(p.slate, s * 0.167, 0.586, -0.588, 0.112, 0.125, 0.381, -0.391, 0.292 * s);
    m.part(0);
  }
  rod(p.gold, [0, 1.127, 0.559], [0, 1.06, 0.884], 0.121, 0.026);
  band(p.sand, 0.952, 0.497, 0.061);
  if (master) {
    ell(p.ink, 0, 1.559, 0, 0.58, 0.242, 0.541);
    for (let i = 0; i < 26; i++)
      rod(
        i % 2 ? p.sand : p.tan,
        [0.552 * sin((i * tau) / 26), 0.674, 0.532 * cos((i * tau) / 26)],
        [0.688 * sin((i * tau) / 26), 0.28, 0.662 * cos((i * tau) / 26)],
        0.063,
        0.092,
      );
    m.part(5);
    rod(p.brown, [0.843, 0.476, 0.186], [0.961, 1.307, 0.141], 0.044);
    ell(p.bark, 0.968, 1.32, 0.149, 0.189, 0.094, 0.18);
    flame(0.967, 1.328, 0.136, 0.137);
    m.part(0);
  } else {
    ell(p.silver, 0, 1.055, 0.754, 0.295, 0.079, 0.084);
    ell(p.ink, 0.195, 1.071, 0.832, 0.022, 0.022, 0.014);
    for (const s of sides)
      ell(p.sky, -0.296, 1.055 + s * 0.058, 0.752, 0.095, 0.044, 0.046, 0, 0, -s * 0.605);
  }
  return m;
}
function origami(flying: boolean) {
  const { m, head, block, ell, rod, gem } = sculpt();
  if (!flying) {
    head(p.paper, 0, 0.793, 0, 0.657, 0.683, 0.384, false, 0.061, 0.904, 0.26);
    for (const s of sides) rod(p.cloud, [s * 0.571, 0.164, 0], [s * 0.571, 1.329, 0], 0.124);
    for (const s of sides) ell(p.white, 0.198 * s, 1.424, 0, 0.254, 0.088, 0.148, 0, 0, -0.328 * s);
  } else {
    block(p.paper, 0, 0.317, 0, 0.386, 0.175, 0.283);
    rod(p.white, [0, 0.331, 0], [0.06, 1.022, 0.213], 0.117, 0.142, 6);
    head(p.paper, 0, 1.167, 0.197, 0.35, 0.31, 0.331, false, 0, 0.663, 0.693);
    rod(p.gold, [0, 1.072, 0.474], [0, 1.015, 0.759], 0.087, 0.005, 5);
    m.part(5);
    for (const s of sides) {
      rod(p.white, [s * 0.066, 0.804, 0], [s * 1.082, 1.389, -0.184], 0.259, 0.004, 4);
      rod(p.cloud, [s * 0.094, 0.705, 0.01], [s * 0.958, 1.07, 0.008], 0.164, 0.011, 4);
    }
    m.part(15);
    rod(p.paper, [0, 0.61, -0.092], [0, 1.727, -0.691], 0.167, 0.004, 4);
    m.part(0);
  }
  blossom(m, 0, flying ? 0.306 : 0.437, flying ? 0.304 : 0.386, 0.118, p.red);
  for (const s of sides) gem(0.887 * s, 0.534 + 0.313 * s, 0.013, 0.084, p.mint);
  return m;
}
function miso(tower: boolean) {
  const { m, head, ell, band, rod, block } = sculpt();
  if (tower) {
    band(p.sand, 0.321, 0.661, 0.536, 0.76);
    for (let i = 0; i < 17; i++)
      rod(
        p.tan,
        [0.666 * sin((i * tau) / 17), 0.07, 0.666 * cos((i * tau) / 17)],
        [0.738 * sin((i * tau) / 17), 0.568, 0.738 * cos((i * tau) / 17)],
        0.042,
      );
    band(p.brown, 0.151, 0.699, 0.065);
    rod(p.brown, [0.796, 0.303, 0.11], [0.924, 1.826, 0.048], 0.045);
    block(p.tan, 0.923, 1.829, 0.05, 0.119, 0.198, 0.091);
  }
  const y = tower ? 0.992 : 0.544,
    r = tower ? 0.58 : 0.671;
  head(p.tan, 0, y, 0, r, 0.522, r, tower, 0.008, 0.944, 0.578);
  band(p.brown, y - 0.367, r + 0.01, 0.073);
  band(p.brown, y + 0.344, r + 0.038, 0.069);
  band(p.sand, y + 0.398, r + 0.064, 0.064);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    if (cos(a) < 0.75)
      rod(p.sand, [sin(a) * r, y - 0.343, cos(a) * r], [sin(a) * r, y + 0.334, cos(a) * r], 0.022);
  }
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 8 - j * 3; k++) {
      const a = (k * tau) / (8 - j * 3),
        w = (0.718 - 0.266 * j) * r;
      ell(
        (k + j) % 2 ? p.gray : p.slate,
        w * sin(a),
        y + 0.521 + j * 0.194,
        w * cos(a),
        0.203,
        0.172,
        0.205,
        0.21 * k,
        0.42 * k,
        0.24 * k,
        8,
      );
    }
  return m;
}
function chicken(rooster: boolean) {
  const { m, head, ell, rod, feet } = sculpt();
  feet(p.orange, 0.252, 0.815);
  const y = rooster ? 1.194 : 0.803;
  if (rooster) {
    ell(p.tan, 0, 0.596, -0.015, 0.54, 0.549, 0.519);
    ell(p.beige, 0, 0.541, 0.262, 0.343, 0.396, 0.327);
    m.part(15);
    for (const s of sides) ell(p.green, s * 0.186, 0.771, -0.534, 0.128, 0.554, 0.121, -0.717, 0, -0.308 * s);
    m.part(0);
    ell(p.red, 0, 1.005, 0.52, 0.087, 0.159, 0.061);
  }
  head(
    rooster ? p.sand : p.orange,
    0,
    y,
    0,
    rooster ? 0.445 : 0.593,
    rooster ? 0.426 : 0.558,
    rooster ? 0.457 : 0.551,
    rooster,
    0.05,
    0.888,
  );
  for (let j = -1; j <= 1; j++)
    ell(
      p.red,
      0,
      y + (rooster ? 0.43 : 0.53),
      j * 0.146,
      0.084,
      (rooster ? 0.212 : 0.121) - Math.abs(j) * 0.04,
      0.108,
    );
  rod(
    p.gold,
    [0, y - 0.063, rooster ? 0.432 : 0.515],
    [0, y - 0.133, rooster ? 0.661 : 0.77],
    0.119,
    0.004,
    6,
  );
  m.part(5);
  for (const s of sides) {
    for (let j = 0; j < 3; j++)
      ell(
        j === 2 ? p.amber : p.orange,
        s * (0.561 + 0.092 * j),
        0.739 + j * 0.122,
        0.032 - 0.106 * j,
        0.133,
        0.465,
        0.123,
        0.138,
        0,
        -s * (0.964 - j * 0.182),
      );
    for (let j = 0; j < 4; j++)
      ell(
        j % 2 ? p.cream : p.brown,
        s * (0.637 + 0.079 * j),
        0.734 + j * 0.112,
        0.137 - 0.053 * j,
        0.028,
        0.039,
        0.021,
      );
  }
  m.part(0);
  return m;
}
function indigo(wrapped: boolean) {
  const { m, head, block, ell, rod } = sculpt();
  const skin = head(p.indigo, 0, 0.827, 0, 0.683, 0.69, 0.419, wrapped, 0.007, 0.972, 0.33);
  for (const s of sides) {
    ell(p.blue, s * 0.645, 0.853, 0.023, 0.142, 0.624, 0.379);
    for (let j = -2; j <= 2; j++) {
      const x = 0.228 * j,
        y = 0.821 + 0.432 * s;
      if (wrapped || j % 2 === 0) blossom(m, x, y, skin(x, y), 0.083, p.white);
      if (wrapped || j % 2 !== 0) blossom(m, x, y, -skin(x, y), 0.086, p.ice);
    }
    for (let j = -1; j <= 1; j++)
      blossom(m, 0.523 * s, 0.821 + 0.204 * j, skin(0.523 * s, 0.821 + 0.204 * j), 0.067, p.paper);
    if (wrapped) {
      m.part(13);
      rod(p.gold, [0.563 * s, 0.383, 0], [0.69 * s, 0.957, 0], 0.026);
      block(p.blue, 0.728 * s, 0.6, 0.151, 0.162, 0.261, 0.206, 0.63);
      m.part(0);
    }
  }
  if (wrapped)
    for (const s of sides) ell(p.ice, s * 0.214, 0.802, -0.444, 0.267, 0.163, 0.088, 0.094, 0, s * 0.31);
  else block(p.denim, 0, 0.179, 0, 0.412, 0.136, 0.332);
  return m;
}
export const tokai = {
  'gifu-oriben': () => oribe(false),
  'gifu-oribe-musha': () => oribe(true),
  'gifu-ukaidori': () => cormorant(false),
  'gifu-ushou-dori': () => cormorant(true),
  'gifu-washigamin': () => origami(false),
  'gifu-kamiori-dori': () => origami(true),
  'aichi-hatchon': () => miso(false),
  'aichi-miso-yagura': () => miso(true),
  'aichi-tebasakky': () => chicken(false),
  'aichi-kokekokkochin': () => chicken(true),
  'aichi-shiborin': () => indigo(false),
  'aichi-arimatsu-zome': () => indigo(true),
};
