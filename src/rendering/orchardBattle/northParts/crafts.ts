import { sculpt, p, sides, cos, sin, tau, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';

function kokeshi(princess: boolean) {
  const { m, head, ell, band, rod } = sculpt();
  const kimono = princess ? p.berry : p.sand;
  shape(m, kimono, [
    [0, 0.032, 0, 0.419],
    [0, 0.227, 0, 0.407],
    [0, 0.727, 0, 0.277],
    [0, 0.878, 0, 0.378],
    [0, 0.977, 0, 0.291],
  ]);
  band(p.red, 0.059, 0.449, 0.088, 0.432);
  band(princess ? p.gold : p.red, 0.658, 0.319, 0.095, 0.307);
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6;
    ell(princess ? p.blush : p.red, 0.369 * sin(a), 0.277, 0.368 * cos(a), 0.087, 0.091, 0.086);
  }
  blossom(m, 0, 0.355, 0.383, 0.166, princess ? p.cream : p.red);
  ell(p.hairBlack, 0, 1.374, -0.073, 0.565, 0.53, 0.516);
  head(p.beige, 0, 1.357, 0.117, 0.481, 0.442, 0.414, false, 0, 0.899);
  for (let i = -3; i <= 3; i++)
    ell(
      p.hairBlack,
      0.125 * i,
      1.689 - 0.079 * Math.abs(i),
      0.386 - 0.035 * Math.abs(i),
      0.109,
      0.134,
      0.091,
      0,
      0,
      -i * 0.088,
    );
  for (const s of sides) {
    ell(p.hairBlack, s * 0.443, 1.311, 0.175, 0.113, 0.301, 0.138);
    if (princess) {
      ell(kimono, s * 0.371, 0.604, 0.109, 0.153, 0.28, 0.16, 0, 0, -s * 0.717);
      ell(p.hairBlack, s * 0.393, 1.753, -0.038, 0.205, 0.203, 0.196);
      rod(p.ochre, [s * 0.211, 1.661, 0.078], [s * 0.624, 1.87, 0.038], 0.026);
    }
  }
  blossom(m, -0.362, 1.733, 0.264, princess ? 0.241 : 0.148, p.red);
  if (princess)
    for (let j = -3; j <= 3; j++) {
      const a = 0.29 * j;
      rod(
        j % 2 ? p.gold : p.paper,
        [0.515, 0.554, 0.298],
        [0.545 + 0.392 * sin(a), 0.546 + 0.392 * cos(a), 0.313],
        0.014,
        0.069,
      );
    }
  return m;
}
function koboshi(banner: boolean) {
  const { m, ell, head, rod, block, loop } = sculpt();
  ell(p.red, 0, 0.59, 0, 0.587, 0.558, 0.536);
  ell(p.brick, 0, 1.089, -0.043, 0.442, 0.446, 0.395);
  head(p.paper, 0, 1.084, 0.105, 0.389, 0.373, 0.344, banner, 0.022, 0.806);
  ell(p.ink, 0, 1.399, 0.064, 0.247, 0.116, 0.263);
  for (const s of sides) {
    rod(banner ? p.gold : p.paper, [s * 0.237, 0.777, 0.384], [-s * 0.17, 0.419, 0.487], 0.038);
    if (banner) {
      rod(p.brown, [s * 0.413, 0.439, -0.302], [s * 0.513, 1.883, -0.302], 0.029);
      block(p.red, s * 0.566, 1.461, -0.287, 0.188, 0.347, 0.031);
      block(p.gold, s * 0.566, 1.774, -0.288, 0.202, 0.031, 0.036);
      ell(p.gold, s * 0.566, 1.47, -0.247, 0.093, 0.093, 0.029);
    } else {
      m.part(19);
      loop(p.mint, 0.072 * s, 0.363 + s * 0.12, 0, 0.674, 0.599, 0.026);
      m.part(0);
    }
  }
  if (banner) loop(p.gold, 0, 0.494, 0, 0.586, 0.537, 0.051);
  return m;
}
function cow(bull: boolean) {
  const { m, head, ell, rod, loop } = sculpt();
  const red = bull ? p.brick : p.red;
  ell(red, 0, 0.613, -0.157, 0.448, 0.458, 0.718);
  for (const s of sides) {
    for (const j of sides) {
      m.part(j > 0 ? 12 : 11);
      rod(red, [s * 0.282, 0.105, j * 0.415 - 0.159], [s * 0.282, 0.586, j * 0.415 - 0.159], 0.098, 0.137);
      ell(p.ink, s * 0.282, 0.099, j * 0.415 - 0.153, 0.125, 0.102, 0.141);
      m.part(0);
    }
    for (let j = -1; j <= 1; j++) {
      ell(p.paper, s * 0.415, 0.613, -0.166 + j * 0.229, 0.047, 0.083, 0.081);
      ell(p.night, s * 0.449, 0.613, -0.166 + j * 0.229, 0.031, 0.048, 0.047);
    }
  }
  head(red, 0, 1.006, 0.285, 0.558, 0.462, 0.479, bull, 0.049, 0.932, 0.612);
  for (const s of sides) {
    ell(p.night, s * 0.546, 1.134, 0.161, 0.186, 0.121, 0.129, 0, 0, s * 0.317);
    ell(p.paper, s * 0.222, 1.265, 0.709, 0.126, 0.038, 0.024, 0, 0, s * 0.134);
    shape(
      m,
      bull ? p.gold : p.ink,
      [
        [s * 0.341, 1.36, 0.229, 0.099],
        [s * 0.533, 1.464, 0.169, 0.081],
        [s * (bull ? 0.659 : 0.548), bull ? 1.892 : 1.587, 0.126, 0.007],
      ],
      true,
    );
  }
  ell(p.paper, 0, 0.838, 0.726, 0.335, 0.152, 0.135);
  for (const s of sides) ell(p.ink, s * 0.113, 0.856, 0.839, 0.044, 0.033, 0.026);
  loop(bull ? p.gold : p.beige, 0, 0.681, 0.194, 0.417, 0.424, 0.051);
  ell(p.gold, 0, 0.55, 0.596, 0.116, 0.126, 0.085);
  m.part(15);
  rod(p.night, [0, 0.774, -0.724], [0.141, 0.414, -0.951], 0.037);
  ell(p.ink, 0.141, 0.407, -0.954, 0.062, 0.124, 0.066);
  m.part(0);
  return m;
}
function shogi(promoted: boolean) {
  const { m, feet, head, rod, ell, block, gem } = sculpt();
  feet(p.brown);
  head(p.sand, 0, 0.839, 0, 0.502, 0.587, 0.295, true, 0.008, 1, 0.199);
  for (const s of sides) {
    rod(p.tan, [s * 0.461, 1.372, 0], [0, 1.625, 0], 0.092, 0.071);
    rod(p.brick, [0, 1.097, 0.311], [s * 0.159, 1.237, 0.311], 0.039);
    m.part(13);
    rod(p.brown, [s * 0.406, 0.787, 0], [s * 0.669, 0.627, 0.096], 0.084);
    m.part(14);
    ell(p.beige, s * 0.669, 0.627, 0.096, 0.124, 0.133, 0.127);
    m.part(0);
    if (promoted) {
      rod(p.gold, [s * 0.149, 1.514, 0.103], [s * 0.545, 1.972, -0.006], 0.115, 0.008);
      for (let j = 0; j < 3; j++) block(p.night, s * 0.479, 1.207 + j * 0.107, -0.013, 0.139, 0.057, 0.349);
    }
  }
  if (promoted) {
    block(p.night, 0, 1.467, 0, 0.519, 0.163, 0.331, 0.523);
    gem(0, 1.531, 0.358, 0.123, p.red);
  } else {
    m.part(14);
    rod(p.bark, [-0.674, 0.48, 0.093], [-0.765, 1.137, 0.093], 0.042);
    for (const s of sides) ell(p.red, -0.763 + s * 0.092, 1.159, 0.093, 0.143, 0.18, 0.067, 0, 0, -s * 0.289);
    ell(p.yellow, -0.764, 1.151, 0.15, 0.074, 0.076, 0.047);
    m.part(0);
  }
  m.part(14);
  rod(p.bark, [0.607, 0.055, 0.16], [0.829, 1.608, 0.16], 0.036);
  rod(promoted ? p.gold : p.silver, [0.824, 1.569, 0.16], [0.881, 1.988, 0.16], 0.12, 0.004, 5);
  m.part(0);
  return m;
}
function tub(type: 'spring' | 'wappa' | 'fortress') {
  const { m, head, ell, rod, band, loop, feet, block } = sculpt();
  const fortress = type === 'fortress',
    spring = type === 'spring';
  if (!spring) feet(p.brown, 0.336, 0.927);
  for (let i = 0; i < (fortress ? 3 : 1); i++) {
    const r = 0.636 - i * 0.127,
      h = 0.403 + i * 0.512 + (spring ? -0.068 : 0.134);
    if (!spring && i === 0) head(p.sand, 0, h, 0, r, 0.307, r, fortress, 0.041, 0.844, 0.272);
    else band(p.sand, h, r, 0.554, r);
    for (const s of sides) loop(p.brown, 0, h + s * 0.214, 0, r, r, 0.035);
    for (let j = 0; j < 3; j++)
      rod(
        p.bark,
        [r * 0.682, h - 0.127 + j * 0.122, r * 0.751],
        [r * 0.887, h - 0.114 + j * 0.122, r * 0.494],
        0.026,
      );
    if (fortress) {
      band(p.night, h + 0.29, r + 0.131, 0.106, r - 0.05);
      if (i > 0)
        for (let j = -1; j <= 1; j++)
          block(p.bark, j * 0.149, h, 0.991 * Math.sqrt(r * r - (j * 0.149) ** 2), 0.043, 0.086, 0.021);
    }
  }
  if (spring) {
    band(p.sky, 0.618, 0.599, 0.041);
    head(p.ice, 0, 0.963, 0, 0.449, 0.424, 0.435, false, 0.027, 0.878);
    block(p.red, 0, 1.378, 0, 0.312, 0.055, 0.192);
    for (let j = -1; j <= 1; j++)
      ell(p.paper, j * 0.186, 1.523 - 0.114 * Math.abs(j), -0.199, 0.104, 0.227, 0.105, 0, 0, -j * 0.28);
  } else {
    if (fortress) rod(p.gold, [0, 1.874, 0], [0, 2.146, 0], 0.084, 0.008);
    else {
      band(p.beige, 0.89, 0.669, 0.125);
      band(p.brown, 0.971, 0.123, 0.087);
    }
    for (const s of sides) ell(p.tan, s * 0.645, 0.537, 0.046, 0.142, 0.209, 0.133, 0, 0, -s * 0.662);
  }
  return m;
}
export const crafts = {
  'miyagi-kokeshina': () => kokeshi(false),
  'miyagi-kokeshi-hime': () => kokeshi(true),
  'fukushima-koboshi': () => koboshi(false),
  'fukushima-yaoki-koboshi': () => koboshi(true),
  'fukushima-akabekon': () => cow(false),
  'fukushima-akabeko-don': () => cow(true),
  'yamagata-shogi-commander': () => shogi(false),
  'yamagata-ryuo-koma': () => shogi(true),
  'yamagata-yukemurin': () => tub('spring'),
  'akita-magewappan': () => tub('wappa'),
  'akita-wappa-toride': () => tub('fortress'),
};
