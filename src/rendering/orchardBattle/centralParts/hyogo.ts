import { sculpt, p, sides, sin, cos, tau, sprout } from './parts';
import { shape, turnFrom } from '../heroShape';

function octopus() {
  const { m, head, ell, band, rod } = sculpt();
  head(p.vermilion, 0, 1.103, 0, 0.524, 0.521, 0.491, true, 0.023, 0.972);
  ell(p.brick, 0, 0.974, 0.486, 0.144, 0.129, 0.121);
  ell(p.night, 0, 0.974, 0.602, 0.074, 0.073, 0.015);
  for (let i = 0; i < 8; i++) {
    const start = m.vertices.length;
    if (i === 2 || i === 6)
      shape(m, p.vermilion, [
        [0, 0.882, 0.291, 0.119],
        [0, 0.926, 0.717, 0.123],
        [0, 1.233, 0.794, 0.111],
        [0, 1.38, 0.674, 0.074],
        [0, 1.313, 0.583, 0.016],
      ]);
    else {
      shape(m, p.vermilion, [
        [0.104, 0.232, 0.734, 0.015],
        [0.129, 0.128, 0.688, 0.07],
        [0.045, 0.167, 0.674, 0.098],
        [-0.026, 0.438, 0.601, 0.107],
        [0, 0.689, 0.398, 0.14],
        [0, 0.95, 0.27, 0.167],
      ]);
      for (let j = 0; j < 3; j++)
        ell(p.blush, -0.031, 0.279 + j * 0.114, 0.765 - j * 0.082, 0.042, 0.039, 0.028);
    }
    turnFrom(m, start, (i * tau) / 8);
  }
  band(p.brown, 1.494, 0.616, 0.128);
  band(p.tan, 1.646, 0.562, 0.288, 0.256);
  band(p.brown, 1.818, 0.208, 0.074);
  for (let i = 0; i < 24; i++)
    ell(p.sand, 0.51 * sin((i * tau) / 24), 1.591, 0.51 * cos((i * tau) / 24), 0.064, 0.036, 0.064);
  for (const s of sides) rod(p.azure, [s * 0.615, 0.939, 0.028], [s * 0.886, 1.063, 0.076], 0.055, 0.025);
  return m;
}
function bean(pod: boolean) {
  const { m, head, feet, ell, rod } = sculpt();
  feet(pod ? p.forest : p.night, 0.358, 0.786);
  head(p.night, 0, 0.866, 0, 0.766, 0.631, 0.576, pod, -0.039, 1.112);
  ell(p.silver, -0.392, 1.184, 0.411, 0.055, 0.097, 0.022, 0, 0, -0.395);
  for (const s of sides) {
    sprout(m, 0, 1.463, 0.041, s * 1.213);
    if (pod) {
      ell(p.leaf, 0.412 * s, 1.382, 0.011, 0.391, 0.149, 0.298, 0, 0, s * 0.237);
      ell(p.green, 0.732 * s, 0.73, 0, 0.161, 0.111, 0.154);
    }
  }
  if (pod) {
    for (let j = -1; j <= 1; j++) ell(p.lime, j * 0.31, 1.469, 0.176, 0.163, 0.144, 0.179);
    ell(p.green, -0.536, 0.611, 0.499, 0.24, 0.313, 0.078, 0, 0, -0.48);
    rod(p.lime, [-0.433, 0.398, 0.57], [-0.641, 0.823, 0.57], 0.019);
  }
  return m;
}
function onion(great: boolean) {
  const { m, ell, feet, rod } = sculpt();
  feet(p.brown, 0.379, 0.681);
  for (const s of sides) {
    ell(p.cream, 0.361 * s, 0.743, 0, 0.508, 0.526, 0.47);
    shape(m, p.cream, [
      [s * 0.364, 1.036, 0, 0.39],
      [s * 0.321, 1.209, 0.016, 0.221],
      [s * 0.323, 1.446, 0, 0.059],
    ]);
    shape(
      m,
      p.green,
      [
        [s * 0.317, 1.373, 0, 0.065],
        [s * 0.305, 1.558, -0.015, 0.061],
        [s * 0.438, 1.723, 0, 0.047],
        [s * 0.429, 1.831, 0.044, 0.008],
      ],
      true,
    );
    ell(p.ink, s * 0.338, 0.83, 0.467, 0.052, 0.102, 0.024);
    ell(p.white, s * 0.325, 0.865, 0.488, 0.016, 0.022, 0.009);
    ell(p.blush, s * 0.52, 0.721, 0.45, 0.063, 0.034, 0.012);
    if (great) {
      for (let j = 0; j < 3; j++)
        ell(
          j % 2 ? p.sand : p.orange,
          s * (0.589 + j * 0.062),
          1.074 - j * 0.164,
          -0.075,
          0.193,
          0.165,
          0.304,
          0.067,
          0,
          s * 0.476,
        );
      rod(p.ochre, [s * 0.321, 1.274, 0.025], [s * 0.342, 1.349, 0.011], 0.157, 0.118);
      rod(p.brown, [s * 0.258, 0.919, 0.489], [s * 0.449, 0.971, 0.472], 0.026);
    }
  }
  ell(p.night, 0, 0.768, 0.012, 0.157, 0.511, 0.482);
  return m;
}
function abacus(general: boolean) {
  const { m, block, head, rod, feet, ell } = sculpt();
  feet(p.brown, 0.394, 0.981);
  block(p.bark, 0, 0.637, 0, 0.779, 0.473, 0.256, 0.194);
  block(p.sand, 0, 0.637, 0.207, 0.67, 0.379, 0.061);
  head(p.brown, 0, 1.287, 0, 0.782, 0.382, 0.324, general, 0.024, 0.884, 0.259);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.231;
    rod(p.hairBrown, [x, 0.246, 0.307], [x, 1.023, 0.307], 0.019);
    for (let k = 0; k < 4; k++) {
      const y = 0.345 + 0.123 * k + (k > j + 1 ? 0.077 : 0) + (k === 3 ? 0.129 : 0);
      rod(p.tan, [x, y - 0.053, 0.311], [x, y, 0.311], 0.047, 0.102, 8);
      rod(p.brown, [x, y, 0.311], [x, y + 0.05, 0.311], 0.102, 0.047, 8);
    }
  }
  block(general ? p.red : p.brown, 0, 0.741, 0.343, 0.713, 0.035, 0.067);
  if (general) {
    block(p.night, 0, 1.647, 0, 0.89, 0.079, 0.397);
    for (const s of sides)
      for (let i = 0; i < 4; i++)
        ell(p.tan, s * (0.266 + 0.096 * i), 1.693 + 0.083 * i, 0, 0.084, 0.058, 0.081, 0, 0, 0.439 * s);
  } else block(p.beige, 0, 1.646, 0, 0.676, 0.043, 0.287);
  return m;
}
export const hyogo = {
  'hyogo-takotsubo-daisho': octopus,
  'hyogo-kuromamen': () => bean(false),
  'hyogo-kuromame-musha': () => bean(true),
  'hyogo-tamanegin': () => onion(false),
  'hyogo-ootamanegi': () => onion(true),
  'hyogo-sorobanban': () => abacus(false),
  'hyogo-soroban-shogun': () => abacus(true),
};
