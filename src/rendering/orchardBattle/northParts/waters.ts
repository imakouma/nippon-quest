import { sculpt, p, sides, sin, cos, tau, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';

function shell(jet: boolean) {
  const { m, ell, rod, head, feet, gem } = sculpt();
  feet(p.orange, 0.286, 0.94);
  for (let j = -5; j <= 5; j++) {
    const a = 0.212 * j,
      x = sin(a),
      y = cos(a);
    ell(j % 2 ? p.sand : p.beige, 0.62 * x, 0.37 + 0.62 * y, -0.047, 0.181, 0.604, 0.233, 0, 0, -a);
    rod(p.apricot, [0.104 * x, 0.37 + 0.104 * y, 0.104], [1.101 * x, 0.37 + 1.101 * y, 0.077], 0.026, 0.06);
    if (jet) ell(p.blue, 1.116 * x, 0.37 + 1.116 * y, 0.129, 0.065, 0.069, 0.062);
  }
  head(p.beige, 0, 0.83, 0.201, 0.509, 0.388, 0.244, jet, 0, 0.89);
  for (const s of sides) {
    ell(p.sand, s * 0.421, 0.377, -0.07, 0.212, 0.129, 0.166, 0, 0, s * 0.306);
    if (jet) rod(p.sky, [s * 0.437, 0.348, -0.061], [s * 0.648, -0.213, -0.087], 0.069, 0.159);
    for (let j = 0; j < 3; j++) gem(s * (0.599 + j * 0.137), 0.428 + j * 0.166, 0.125, 0.057, p.ice);
  }
  return m;
}
function angel(ice: boolean) {
  const { m, ell, head, loop, block } = sculpt();
  shape(m, p.sky, [
    [0, 0.056, 0, 0.022],
    [0, 0.331, -0.077, 0.144],
    [0, 0.736, 0, 0.321],
    [0, 1.017, 0, 0.22],
  ]);
  ell(p.apricot, 0, 0.727, 0.219, 0.156, 0.216, 0.095);
  head(p.ice, 0, 1.206, 0.021, 0.448, 0.402, 0.383, false, 0.019, 0.823);
  for (const s of sides) {
    ell(p.ice, s * 0.222, 1.549, 0.026, 0.081, 0.199, 0.086, 0, 0, -s * 0.287);
    m.part(5);
    for (let j = 0; j < (ice ? 4 : 1); j++) {
      const length = ice ? 0.533 - 0.054 * j : 0.36;
      ell(
        j % 2 ? p.sky : p.ice,
        s * (0.208 + length * 0.79),
        0.912 - j * 0.111,
        -0.016,
        0.138,
        length,
        0.09,
        0,
        0,
        -s * (0.958 + j * 0.273),
      );
    }
    m.part(0);
    if (ice)
      for (let i = 0; i < 3; i++)
        block(
          i === 1 ? p.sky : p.ice,
          s * (0.128 + i * 0.194),
          0.069,
          i % 2 ? 0.074 : -0.104,
          0.191,
          0.085,
          0.26,
          0.418,
        );
  }
  loop(p.gold, 0, 1.842, 0, ice ? 0.576 : 0.335, ice ? 0.399 : 0.263, 0.035);
  return m;
}

function dragon(kind: 'wakame' | 'blue' | 'spring') {
  const { m, head, ell, rod, gem, loop } = sculpt();
  const green = kind === 'wakame',
    vapor = kind === 'spring';
  const skin = green ? p.green : vapor ? p.ice : p.azure;
  const mane = green ? p.lime : vapor ? p.white : p.sky;
  shape(
    m,
    skin,
    [
      [-0.89, 0.71, -0.382, 0.014],
      [-0.677, 0.331, -0.41, 0.151],
      [-0.239, 0.242, -0.36, 0.221],
      [0.416, 0.303, -0.179, 0.286],
      [0.556, 0.576, 0.008, 0.323],
      [0.339, 0.883, 0.041, 0.271],
      [-0.051, 1.052, 0.053, 0.239],
      [-0.141, 1.462, 0.058, 0.28],
    ],
    true,
  );
  for (let i = 0; i < 8; i++) {
    const a = i * 0.433;
    ell(mane, 0.584 * cos(a), 0.529 - 0.278 * sin(a), 0.083 - 0.281 * sin(a), 0.125, 0.123, 0.103);
  }
  head(skin, 0, 1.469, 0.122, 0.497, 0.436, 0.447, true, 0.074, 0.939);
  ell(mane, 0, 1.331, 0.514, 0.337, 0.156, 0.18);
  for (const s of sides) {
    for (let j = 0; j < 5; j++)
      ell(mane, s * (0.396 + j * 0.024), 1.317 + 0.12 * j, -0.102, 0.129, 0.266, 0.127, 0, 0, -s * 0.841);
    rod(p.gold, [s * 0.24, 1.727, 0.016], [s * 0.399, 2.137, -0.044], 0.074, 0.014);
    rod(p.gold, [s * 0.341, 1.951, -0.018], [s * 0.548, 2.026, -0.092], 0.046, 0.004);
    if (green) {
      shape(
        m,
        p.leaf,
        [
          [0.416 * s, 0.498, -0.171, 0.098, 0.045],
          [0.805 * s, 0.801, -0.234, 0.251, 0.072],
          [0.766 * s, 1.182, -0.302, 0.152, 0.052],
          [1.016 * s, 1.474, -0.308, 0.018, 0.022],
        ],
        true,
      );
      gem(s * 0.201, 1.515, 0.543, 0.047, p.yellow);
    } else if (vapor) {
      blossom(m, s * 0.439, 1.75, 0.183, 0.131, p.blush);
      m.part(19);
      loop(p.mint, 0.115, 0.287 + s * 0.062, 0, 0.686 + s * 0.042, 0.583, 0.031);
      m.part(0);
    } else {
      ell(p.blue, s * 0.423, 0.916, 0.026, 0.143, 0.251, 0.139, 0, 0, -s * 0.604);
      for (let i = -1; i <= 1; i++)
        rod(
          p.cream,
          [s * 0.492 + i * 0.084, 0.809, 0.061],
          [s * 0.569 + i * 0.091, 0.712, 0.177],
          0.047,
          0.004,
        );
    }
    shape(
      m,
      p.gold,
      [
        [s * 0.129, 1.325, 0.677, 0.029],
        [s * 0.469, 1.169, 0.602, 0.022],
        [s * 0.711, 1.267, 0.524, 0.017],
        [s * 0.839, 1.499, 0.41, 0.005],
      ],
      true,
      8,
    );
    ell(p.navy, s * 0.142, 1.372, 0.679, 0.036, 0.025, 0.025);
  }
  return m;
}

function fish(type: 'cave' | 'cake' | 'sword') {
  const { m, ell, head, rod, band, gem } = sculpt();
  const blue = type === 'cave',
    guard = type === 'sword';
  const color = blue ? p.sky : p.paper;
  const skin = head(color, 0, 0.883, 0.043, 0.533, 0.698, 0.463, guard, 0.031, 0.936);
  for (const s of sides) {
    m.part(guard ? 13 : 5);
    ell(p.azure, s * 0.521, 0.732, 0, 0.151, 0.327, 0.084, 0, 0, -s * 0.857);
    m.part(11);
    ell(p.blue, s * 0.146, 0.193, -0.125, 0.109, 0.28, 0.095, 0, 0, s * 0.813);
    m.part(0);
    if (blue) {
      rod(p.gold, [s * 0.138, 1.453, 0.04], [s * 0.189, 1.856, -0.078], 0.074, 0.004);
      rod(p.cream, [s * 0.082, 0.736, 0.481], [s * 0.563, 0.519, 0.353], 0.025, 0.009);
      gem(s * 0.701, 1.29, 0, 0.088, p.ice);
    } else
      for (let j = 0; j < 3; j++) {
        const x = s * (0.211 + j * 0.065),
          y = 1.343 - j * 0.086;
        ell(p.tan, x, y, skin(x, y), 0.065, 0.037, 0.019, 0, 0, s * 0.477);
      }
  }
  if (guard) {
    band(p.red, 1.216, 0.487, 0.1, 0.455, 0, 0.048);
    m.part(14);
    rod(p.bark, [0.646, 0.357, 0.094], [0.791, 0.912, 0.084], 0.049);
    ell(p.gold, 0.787, 0.899, 0.076, 0.157, 0.048, 0.081);
    shape(
      m,
      p.leaf,
      [
        [0.784, 0.899, 0.08, 0.042, 0.023],
        [0.851, 1.228, 0.059, 0.115, 0.044],
        [0.896, 1.547, 0.048, 0.065, 0.038],
        [0.873, 1.827, 0.058, 0.002],
      ],
      true,
    );
    m.part(0);
  }
  return m;
}
function kelp() {
  const { m, head, ell, surf } = sculpt();
  surf(0.581);
  head(p.leaf, 0, 0.548, 0, 0.452, 0.367, 0.371, false, 0.013, 0.822);
  for (let i = -2; i <= 2; i++) {
    const x = 0.19 * i,
      y = 1.784 - Math.abs(i) * 0.22;
    shape(
      m,
      i % 2 ? p.green : p.lime,
      [
        [x * 0.51, 0.632, -0.083, 0.074, 0.06],
        [x, 0.903, -0.158, 0.104, 0.086],
        [x + 0.152, 1.049, -0.183, 0.115, 0.057],
        [x - 0.078, y - 0.125, -0.102, 0.157, 0.063],
        [x + 0.069, y, -0.072, 0.028, 0.02],
      ],
      true,
    );
  }
  for (let j = 0; j < 5; j++)
    ell(p.ice, 0.583 * (j % 2 ? 1 : -1), 0.468 + j * 0.166, 0.05, 0.052, 0.056, 0.052);
  return m;
}
function kappa(large: boolean) {
  const { m, ell, head, feet, rod, band, loop } = sculpt();
  feet(p.green);
  ell(p.forest, 0, 0.756, -0.242, 0.629, 0.691, 0.447);
  loop(p.ochre, 0, 0.734, -0.408, 0.54, 0.591, 0.052, true);
  ell(p.lime, 0, 0.68, 0.04, 0.426, 0.514, 0.387);
  head(p.leaf, 0, 1.264, 0.066, 0.566, 0.446, 0.49, large, 0.017, 1);
  ell(p.yellow, 0, 1.124, 0.547, 0.217, 0.086, 0.135);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    ell(p.green, 0.403 * sin(a), 1.553, 0.049 + 0.353 * cos(a), 0.121, 0.078, 0.131);
  }
  band(p.cream, 1.659, 0.365, 0.115, 0.431, 0, 0.049);
  band(large ? p.sky : p.mint, 1.72, 0.353, 0.017, 0.352, 0, 0.049);
  for (const s of sides) {
    m.part(13);
    ell(p.green, s * 0.488, 0.774, 0.14, large ? 0.206 : 0.122, 0.247, 0.149, 0, 0, -s * 0.766);
    m.part(14);
    ell(p.lime, s * 0.671, 0.797, 0.244, 0.133, 0.139, 0.116);
    m.part(0);
  }
  m.part(14);
  rod(p.forest, [0.641, 0.451, 0.232], [0.943, large ? 1.748 : 1.292, 0.242], 0.081, large ? 0.156 : 0.092);
  for (let j = 0; j < 5; j++)
    ell(p.lime, 0.736 + j * 0.048, 0.854 + j * (large ? 0.186 : 0.101), 0.336, 0.024, 0.027, 0.021);
  m.part(0);
  return m;
}
export const waters = {
  'hokkaido-hotaten': () => shell(false),
  'hokkaido-jet-hotate': () => shell(true),
  'hokkaido-kurioneru': () => angel(false),
  'hokkaido-ryuhyo-tenshi': () => angel(true),
  'iwate-wakamekko': kelp,
  'iwate-wakame-ryu': () => dragon('wakame'),
  'iwate-ryusen-uo': () => fish('cave'),
  'iwate-dragon-blue': () => dragon('blue'),
  'iwate-tono-kappa': () => kappa(false),
  'iwate-oo-kappa': () => kappa(true),
  'miyagi-sasakama-uo': () => fish('cake'),
  'miyagi-sasakama-bushi': () => fish('sword'),
  'yamagata-yunohana-ryu': () => dragon('spring'),
};
