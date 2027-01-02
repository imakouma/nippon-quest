import { sculpt, p, sides, cos, sin, tau, blossom } from './parts';
import { shape } from '../heroShape';

function tulip(bloom: boolean) {
  const { m, rod, ell, head } = sculpt();
  ell(p.tan, 0, 0.177, 0, 0.391, 0.177, 0.323);
  for (const s of sides) ell(p.brown, s * 0.167, 0.118, 0.039, 0.204, 0.114, 0.284);
  rod(p.green, [0, 0.246, 0], [0, 0.737, 0], 0.085, 0.136);
  for (let j = 0; j < 7; j++) {
    const a = (tau * j) / 7,
      x = sin(a),
      z = cos(a);
    shape(m, j % 2 ? p.red : p.vermilion, [
      [0.07 * x, 0.546, 0.07 * z, 0.088],
      [0.39 * x, 0.812, 0.342 * z, 0.317],
      [0.468 * x, 1.291, 0.409 * z, 0.281],
      [0.526 * x, 1.551, 0.481 * z, 0.156],
      [(bloom ? 0.921 : 0.627) * x, 1.804 - 0.087 * cos(j * 3), 0.629 * z, 0.001],
    ]);
  }
  head(p.red, 0, 1.06, 0.226, 0.686, 0.536, 0.56, bloom, -0.013, 1.026);
  for (const s of sides) {
    ell(p.leaf, s * 0.521, 0.671, 0.095, 0.169, bloom ? 0.749 : 0.546, 0.173, 0, 0, -s * 0.746);
    if (bloom) {
      for (let j = -1; j <= 1; j++)
        ell(
          s === 1 ? p.yellow : p.paper,
          0.972 * s + j * 0.069,
          1.221,
          0.127,
          0.096,
          0.188,
          0.099,
          0,
          0,
          -0.37 * j,
        );
      blossom(m, 0.252 * s, 1.464, 0.574, 0.098, p.gold);
    }
  }
  return m;
}
function stoat(winter: boolean) {
  const { m, ell, head, feet, gem } = sculpt();
  const color = winter ? p.white : p.tan;
  feet(color, 0.253, 0.845);
  ell(color, 0, 0.691, 0, 0.426, 0.615, 0.353);
  ell(winter ? p.ice : p.beige, 0, 0.635, 0.224, 0.321, 0.411, 0.153);
  head(color, 0, 1.352, 0.028, 0.561, 0.491, 0.473, winter, 0.016, 0.905);
  for (const s of sides) {
    ell(color, 0.359 * s, 1.721, 0.004, 0.163, 0.21, 0.107, 0, 0, -s * 0.302);
    ell(winter ? p.sky : p.sand, 0.359 * s, 1.742, 0.083, 0.095, 0.126, 0.044, 0, 0, -s * 0.302);
    m.part(13);
    ell(color, s * 0.401, 0.731, 0.147, 0.124, 0.26, 0.128, -0.297, 0, s * (winter ? 0.985 : 0.3));
    m.part(0);
    if (winter)
      for (let j = 0; j < 2; j++) gem(s * (0.759 - j * 0.1), 0.773 + j * 0.633, 0.137, 0.088, p.ice);
  }
  ell(winter ? p.cloud : p.cream, 0, 1.181, 0.439, 0.214, 0.139, 0.121);
  ell(p.bark, 0, 1.245, 0.561, 0.066, 0.043, 0.038);
  m.part(15);
  shape(
    m,
    color,
    [
      [0.139, 0.38, -0.239, 0.137],
      [0.513, 0.444, -0.397, 0.14],
      [0.706, 0.663, -0.39, 0.124],
      [0.76, 1.026, -0.297, 0.096],
    ],
    true,
  );
  ell(p.night, 0.759, 1.082, -0.285, 0.103, 0.156, 0.101, -0.225);
  m.part(0);
  return m;
}
function sushi(layered: boolean) {
  const { m, ell, band, head, feet, rod, loop } = sculpt();
  feet(p.brown, 0.369, 0.695);
  const y = layered ? 0.95 : 0.752;
  if (layered) {
    band(p.sand, 0.363, 0.64, 0.292, 0.712);
    band(p.brown, 0.27, 0.677, 0.062);
    loop(p.tan, 0, 0.501, 0, 0.704, 0.704, 0.048);
  }
  head(p.beige, 0, y, 0, 0.717, 0.417, 0.711, layered, 0.003, 0.946, 0.51);
  band(p.tan, y - 0.315, 0.665, 0.107, 0.719);
  band(p.sand, y + 0.286, 0.723, 0.068);
  band(p.paper, y + 0.361, 0.713, 0.104, 0.677);
  band(p.blush, y + 0.467, 0.645, 0.128, 0.602);
  for (let j = -2; j <= 2; j++) {
    const x = 0.196 * j,
      z = Math.sqrt(0.6 ** 2 - x * x);
    rod('#ffe2cb', [x - 0.057, y + 0.53, z], [x + 0.058, y + 0.53, -z], 0.018);
  }
  for (const s of sides) {
    ell(p.green, s * 0.683, y + 0.187, 0, 0.142, layered ? 0.425 : 0.262, 0.164, 0, 0, -s * 0.688);
    if (layered) ell(p.leaf, s * 0.732, y + 0.171, 0.202, 0.084, 0.321, 0.123, 0, 0, -s * 1.19);
  }
  return m;
}
function kutani(guard: boolean) {
  const { m, head, ell, band, rod } = sculpt();
  band(p.brown, 0.097, 0.411, 0.171, 0.363);
  head(p.beige, 0, 0.806, 0, 0.681, 0.693, 0.605, guard, 0.074, 0.971, 0.872);
  band(p.paper, 1.349, 0.373, 0.125, 0.421);
  band(p.red, 1.46, 0.519, 0.053, 0.55);
  ell(p.beige, 0, 1.488, 0, 0.532, 0.138, 0.513);
  band(p.red, 1.632, 0.095, 0.126, 0.137);
  const colors = [p.blue, p.red, p.green, p.violet, p.ochre];
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13;
    blossom(m, 0.582 * sin(a), 0.452, 0.529 * cos(a), 0.093, colors[i % 5]!);
  }
  m.part(13);
  for (const s of sides) ell(p.red, s * 0.629, 0.988, 0.021, 0.135, 0.173, 0.109, 0, 0, -s * 0.409);
  m.part(0);
  if (guard) {
    m.part(14);
    ell(p.blue, -0.711, 0.677, 0.451, 0.361, 0.419, 0.095);
    ell(p.paper, -0.711, 0.677, 0.526, 0.301, 0.35, 0.079);
    blossom(m, -0.711, 0.677, 0.61, 0.217, p.green);
    rod(p.brown, [0.783, 0.26, 0.256], [0.916, 1.432, 0.149], 0.044);
    rod(p.ink, [0.916, 1.432, 0.149], [0.952, 1.719, 0.075], 0.105, 0.004);
    ell(p.sand, 0.847, 0.744, 0.195, 0.111, 0.124, 0.112);
    m.part(0);
  }
  return m;
}
function salt(large: boolean) {
  const { m, head, ell, rod, gem, surf } = sculpt();
  surf(0.931);
  head(p.white, 0, 0.782, 0, 0.728, 0.553, 0.595, large, 0.021, 0.971, 0.839);
  rod(p.paper, [0, 0.255, 0], [0, 0.508, 0], 0.883, 0.711, 15);
  rod(p.white, [0, 0.913, 0], [0, 1.663, 0], 0.705, 0.098, 12);
  gem(0, 1.677, 0, 0.133, p.ice);
  for (const s of sides) {
    for (let i = 0; i < (large ? 4 : 2); i++) {
      const x = 0.643 + 0.192 * sin(i * 2);
      gem(x * s, 0.713 + i * 0.25, 0.042 + i * 0.037, i % 2 ? 0.095 : 0.134, i % 2 ? p.sky : p.ice);
    }
    if (large) ell(p.ice, s * 0.351, 1.269, 0, 0.182, 0.251, 0.219, 0, 0, -0.512 * s);
  }
  return m;
}
function lacquer(guard: boolean) {
  const { m, head, ell, rod, band } = sculpt();
  band(p.bark, 0.155, 0.51, 0.291, 0.363);
  band(p.ochre, 0.076, 0.511, 0.051);
  head(p.red, 0, 0.813, 0, 0.711, 0.564, 0.693, guard, 0, 0.968, 0.785);
  band(p.gold, 1.202, 0.78, 0.094, 0.789);
  if (guard) {
    ell(p.night, 0, 1.266, 0, 0.782, 0.291, 0.792);
    band(p.gold, 1.523, 0.246, 0.132, 0.228);
  } else band(p.brick, 1.251, 0.735, 0.016);
  for (const s of sides) {
    rod(p.bark, [s * 0.532, 0.75, 0], [s * 0.862, 0.703, 0.168], 0.084, 0.067);
    ell(p.red, s * 0.866, 0.702, 0.169, 0.12, 0.122, 0.118);
    for (let j = 0; j < 7; j++) {
      const a = 0.87 + j * 0.319;
      ell(
        p.gold,
        s * 0.716 * sin(a),
        0.781 + 0.109 * cos(j * 0.865),
        0.684 * cos(a),
        0.034,
        0.051,
        0.036,
        0,
        0,
        -0.722 * s,
      );
    }
    if (guard) ell(p.night, s * 0.731, 0.855, 0.079, 0.129, 0.084, 0.189);
  }
  return m;
}
function glasses(professor: boolean) {
  const { m, ell, rod, loop, feet } = sculpt();
  const frame = professor ? p.gold : p.navy;
  feet(frame, 0.431, 0.819);
  loop(p.gold, 0, professor ? 1.613 : 1.521, 0, professor ? 0.516 : 0.414, 0.33, 0.034);
  rod(frame, [-0.495, 0.949, 0.025], [0.495, 0.949, 0.025], 0.111);
  for (const s of sides) {
    const x = 0.479 * s;
    ell(p.ice, x, 0.875, 0, 0.427, 0.434, 0.212);
    loop(frame, x, 0.875, 0.036, 0.439, 0.456, 0.085, true);
    ell(p.night, x - 0.054 * s, 0.852, 0.219, 0.084, 0.137, 0.026);
    ell(p.white, x - 0.055 * s, 0.913, 0.246, 0.035, 0.041, 0.013);
    ell(p.white, x - 0.154, 0.979, 0.2, 0.041, 0.109, 0.016, 0, 0, -0.58);
    rod(frame, [0.9 * s, 0.935, 0], [0.85 * s, 0.721, -0.692], 0.059);
    ell(frame, s * 0.846, 0.639, -0.681, 0.066, 0.186, 0.063, 0.365);
    if (professor) ell(p.paper, s * 0.184, 0.433, 0.263, 0.278, 0.128, 0.106, 0, 0, s * 0.361);
  }
  if (professor) ell(p.paper, 0, 0.304, 0.11, 0.246, 0.289, 0.105);
  return m;
}
function washi(swirl: boolean) {
  const { m, head, block, ell, rod, gem } = sculpt();
  for (let j = 0; j < (swirl ? 4 : 1); j++) {
    const y = 0.728 + j * 0.031,
      z = -0.156 - j * 0.108;
    ell(j % 2 ? p.cloud : p.paper, 0, y, z, 0.603, 0.696, 0.099, 0, 0, (j - 1) * 0.313);
  }
  head(p.paper, 0, 0.775, 0, 0.602, 0.606, 0.314, swirl, 0.014, 0.894, 0.307);
  rod(p.white, [-0.614, 1.354, 0], [0.616, 1.354, 0], 0.137, 0.144);
  for (const s of sides) {
    block(p.cloud, 0.332 * s, 0.169, 0.039, 0.103, 0.167, 0.108, 0.517);
    ell(p.sand, 0.617 * s, 1.354, 0, 0.019, 0.089, 0.09);
    ell(p.white, 0.632 * s, 0.702, 0.024, 0.263, 0.112, 0.118, 0, 0, s * (swirl ? 0.781 : -0.304));
    if (swirl)
      for (let i = 0; i < 3; i++)
        gem(s * (0.881 + 0.089 * cos(i * 2)), 0.37 + 0.535 * i, 0.312 * cos(i), 0.074, p.mint);
  }
  return m;
}
export const hokuriku = {
  'toyama-tulipon': () => tulip(false),
  'toyama-mankai-churi': () => tulip(true),
  'toyama-okojon': () => stoat(false),
  'toyama-fubuki-okojo': () => stoat(true),
  'toyama-masuzushin': () => sushi(false),
  'toyama-oo-masuzushi': () => sushi(true),
  'ishikawa-gosai-bon': () => kutani(false),
  'ishikawa-gosai-musha': () => kutani(true),
  'ishikawa-hamashion': () => salt(false),
  'ishikawa-oo-hamashion': () => salt(true),
  'ishikawa-wajimanurin': () => lacquer(false),
  'ishikawa-kaga-nurimaru': () => lacquer(true),
  'fukui-meganen': () => glasses(false),
  'fukui-megane-hakase': () => glasses(true),
  'fukui-kamisukin': () => washi(false),
  'fukui-kami-fubuki': () => washi(true),
};
