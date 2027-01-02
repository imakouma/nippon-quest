import { sculpt, p, sides, sin, cos, tau, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';

function slime(green: boolean) {
  const { m, ell, head, gem, crown, loop } = sculpt();
  const colors = green ? [p.green, p.leaf, p.lime, p.mint] : [p.blue, p.azure, p.sky, p.mint];
  const body = colors[1]!;
  head(body, 0, 0.672, 0, 0.712, 0.662, 0.662, true, 0.096, 1.124);
  shape(m, body, [
    [0, 1.004, 0, 0.583],
    [0.056, 1.259, 0, 0.397],
    [0.129, 1.533, 0, 0.192],
    [0.059, 1.74, 0, 0.005],
  ]);
  for (let j = 0; j < 4; j++) {
    const r = 0.831 - 0.048 * j;
    loop(colors[j]!, 0, 0.144 + 0.1 * j, 0, r, r * 0.88, 0.083);
  }
  for (const s of sides) {
    ell(body, s * 0.611, 0.306, 0, 0.313, 0.249, 0.347);
    for (let j = 0; j < (green ? 4 : 2); j++)
      gem(s * (0.823 + 0.136 * sin(j * 2)), 0.606 + j * 0.231, 0.088, 0.08, colors[j % 4]!);
  }
  ell(p.green, 0.098, 1.488, 0, 0.419, 0.086, 0.397);
  crown(1.589, 0.985);
  if (green) blossom(m, -0.358, 1.323, 0.193, 0.157, p.blush);
  return m;
}
function snowStatue() {
  const { m, head, block, rod, ell } = sculpt();
  block(p.sky, 0, 0.111, 0, 0.812, 0.106, 0.556);
  block(p.ice, 0, 0.232, 0, 0.711, 0.061, 0.46);
  block(p.cloud, 0, 0.952, 0, 0.463, 0.411, 0.361);
  block(p.white, 0, 0.964, 0.241, 0.391, 0.287, 0.19);
  head(p.ice, 0, 1.646, 0.035, 0.502, 0.407, 0.459, true, 0.053, 1.077, 0.296);
  for (const s of sides) {
    block(p.ice, s * 0.27, 0.474, 0, 0.213, 0.202, 0.232);
    block(p.white, s * 0.301, 0.352, 0.133, 0.231, 0.093, 0.264);
    block(p.paper, s * 0.556, 1.142, -0.019, 0.224, 0.216, 0.218);
    rod(p.cloud, [s * 0.561, 1.162, 0], [s * 0.862, 1.426, 0.193], 0.167);
    block(p.ice, s * 0.868, 1.539, 0.182, 0.247, 0.272, 0.237);
    for (let i = -1; i <= 1; i++) block(p.white, s * 0.861 + i * 0.136, 1.588, 0.395, 0.063, 0.129, 0.056);
    block(p.white, s * 0.34, 2.046, 0.011, 0.103, 0.139, 0.329);
    rod(p.sky, [0, 0.827, 0.445], [s * 0.163, 1.056, 0.447], 0.043);
    ell(p.azure, s * 0.255, 1.671, 0.496, 0.048, 0.069, 0.034);
  }
  return m;
}
function frost(rank: 'tree' | 'king' | 'storm') {
  const { m, head, ell, feet, crown, rod, gem, loop } = sculpt();
  const king = rank !== 'tree',
    storm = rank === 'storm';
  feet(p.sky, 0.332, 1.26);
  ell(p.ice, 0, 0.839, 0, 0.591, 0.706, 0.465);
  for (let j = 0; j < 13; j++) {
    const a = (tau * j) / 13;
    ell(king ? p.white : p.cloud, 0.442 * sin(a), 0.838, 0.344 * cos(a), 0.189, 0.411, 0.171);
    if (king && cos(a) < 0.2)
      ell(
        storm ? p.azure : p.sky,
        0.663 * sin(a),
        0.799,
        0.721 * cos(a),
        0.191,
        0.731,
        0.216,
        0.198,
        0,
        -0.21 * sin(a),
      );
  }
  head(storm ? p.azure : p.sky, 0, 1.456, 0.105, 0.496, 0.464, 0.452, true, 0.033, 0.981);
  for (const s of sides) {
    for (let i = 0; i < 5; i++)
      ell(p.white, s * (0.35 + 0.051 * sin(i)), 1.156 + 0.157 * i, 0.173, 0.17, 0.177, 0.174);
    for (let i = 0; i < 3; i++) {
      ell(p.ice, s * (0.495 + i * 0.139), 1.152 - i * 0.086, 0, 0.226, 0.235, 0.224);
      rod(
        p.sky,
        [s * 0.803 + i * 0.069, 0.898, 0.072],
        [s * 0.847 + i * 0.074, 0.558 - 0.059 * i, 0.204],
        0.08,
        0.005,
      );
    }
    if (king) {
      rod(p.sky, [s * 0.271, 1.773, 0], [s * 0.671, 2.344, -0.162], 0.119, 0.011, 6);
      rod(p.sky, [s * 0.497, 2.036, -0.069], [s * 0.458, 2.294, -0.164], 0.055, 0.007, 6);
      for (let j = 0; j < 3; j++)
        ell(
          p.paper,
          s * (0.055 + 0.097 * j),
          1.094 + 0.053 * j,
          0.491,
          0.095,
          0.254 - 0.024 * j,
          0.105,
          0,
          0,
          -s * 0.228,
        );
    }
    if (storm) {
      ell(p.white, s * 0.232, 1.479, 0.511, 0.073, 0.081, 0.049);
      for (let j = 0; j < 4; j++)
        gem(s * (0.962 + 0.168 * sin(j * 2)), 0.669 + j * 0.361, -0.155, 0.079, p.ice);
    }
  }
  for (let j = -2; j <= 2; j++)
    ell(p.white, 0.158 * j, 1.84 - 0.043 * Math.abs(j), 0.147, 0.153, 0.176, 0.171);
  if (king) {
    crown(2.034, 1.189);
    rod(p.blue, [0.848, 0.069, 0.226], [0.83, 1.774, 0.214], 0.047);
    rod(p.ice, [0.83, 1.673, 0.214], [0.82, 2.181, 0.218], 0.138, 0.003, 6);
  } else for (let j = -2; j <= 2; j++) ell(p.white, 0.144 * j, 1.119, 0.465, 0.109, 0.091, 0.095);
  if (storm) {
    m.part(19);
    for (let j = 0; j < 3; j++)
      loop(p.mint, 0, 0.239 + j * 0.113, 0, 0.811 + j * 0.108, 0.659 + j * 0.086, 0.021);
    m.part(0);
  }
  return m;
}
export const winter = {
  'fukushima-midboss-goshiki-slime': () => slime(false),
  'fukushima-midboss-goshiki-slime.p0': () => slime(true),
  'hokkaido-midboss-setsuzo-golem': snowStatue,
  'yamagata-midboss-juhyon': () => frost('tree'),
  'yamagata-boss-juhyo-no-kami': () => frost('king'),
  'yamagata-boss-juhyo-no-kami.p0': () => frost('storm'),
};
