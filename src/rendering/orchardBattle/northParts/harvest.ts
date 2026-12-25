import { sculpt, p, sides, cos, sin, tau, sprout, blossom } from '../centralParts/parts';
import { shape } from '../heroShape';
import { face } from '../aomoriParts';

function melon(lord: boolean) {
  const { m, ell, rod, head, feet, band } = sculpt();
  feet(p.green);
  const skin = head(p.leaf, 0, 0.894, 0, 0.708, 0.716, 0.708, lord, -0.055);
  for (let j = 0; j < 10; j++)
    for (const s of sides) {
      for (let i = -5; i < 5; i++) {
        const point = (t: number): [number, number, number] => {
          const a = (j * tau) / 10 + s * t * 0.206,
            b = t * 0.239;
          return [0.713 * cos(b) * sin(a), 0.894 + 0.72 * sin(b), 0.713 * cos(b) * cos(a)];
        };
        const [x, y, z] = point(i + 0.5);
        if (z > 0 && Math.abs(x) < 0.43 && y > 0.572 && y < 1.105) continue;
        rod(p.sprout, point(i), point(i + 1), 0.017);
      }
    }
  const top = lord ? 1.805 : 1.554;
  if (lord) {
    band(p.orange, 1.369, 0.603, 0.206, 0.447);
    ell(p.green, 0, 1.571, -0.078, 0.611, 0.287, 0.61);
    for (const s of sides) {
      shape(
        m,
        p.forest,
        [
          [s * 0.567, 0.777, 0, 0.073],
          [s * 0.824, 0.603, 0.14, 0.068],
          [s * 0.866, 0.979, 0.213, 0.044],
        ],
        true,
      );
      ell(p.lime, s * 0.839, 0.937, 0.236, 0.199, 0.395, 0.097, 0, 0, -s * 0.284);
      rod(p.green, [s * 0.745, 0.65, 0.316], [s * 0.932, 1.212, 0.321], 0.026, 0.007);
    }
  } else ell(p.sprout, -0.37, 1.192, skin(-0.37, 1.192), 0.081, 0.053, 0.029);
  rod(p.forest, [0, top - 0.079, 0], [0, top + 0.253, 0], 0.063);
  rod(p.green, [-0.238, top + 0.223, 0.035], [0.247, top + 0.246, -0.035], 0.055);
  sprout(m, 0, top + 0.152, 0.01, 1);
  return m;
}
function potato(giant: boolean) {
  const { m, ell, head, feet, rod } = sculpt();
  feet(p.brown, 0.349, 0.861);
  const skin = head(p.sand, 0, 0.792, 0, 0.674, 0.614, 0.553, giant, 0.032, 1, 0.695);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    ell(j % 3 ? p.sand : p.tan, 0.57 * sin(a), 0.813 + 0.489 * cos(a), -0.186, 0.179, 0.161, 0.241);
    const x = 0.493 * sin(a),
      y = 0.794 + 0.43 * cos(a);
    ell(p.tan, x, y, skin(x, y), 0.052, 0.036, 0.022);
  }
  if (giant)
    for (const s of sides) {
      rod(p.brown, [s * 0.481, 0.746, 0], [s * 0.832, 0.948, 0.083], 0.167);
      ell(p.tan, s * 0.819, 1.002, 0.161, 0.278, 0.282, 0.251);
      for (let j = -1; j <= 1; j++) ell(p.sand, s * 0.816 + j * 0.109, 1.084, 0.334, 0.082, 0.111, 0.071);
      rod(p.green, [s * 0.269, 1.315, 0], [s * 0.365, 1.557, 0], 0.071, 0.033);
      sprout(m, s * 0.35, 1.498, 0, s * 0.817);
    }
  return m;
}
function peach(halo: boolean) {
  const { m, ell, block, loop, feet, gem } = sculpt();
  feet(p.leaf, 0.26, 0.712);
  const skins = sides.map((s) =>
    block(halo ? p.apricot : p.blush, s * 0.193, 0.854, 0, 0.517, 0.633, 0.56, 0.957),
  );
  face(m, (x, y) => Math.max(...skins.map((f) => f(x, y))), 0.842, 0.228, 1);
  shape(m, halo ? p.blush : p.berry, [
    [0, 1.184, 0, 0.377],
    [0, 1.415, 0, 0.219],
    [0.123, 1.664, 0, 0.008],
  ]);
  for (const s of sides) {
    sprout(m, s * 0.15, 1.286, -0.071, s * 1.196);
    for (let j = 0; j < (halo ? 3 : 1); j++)
      ell(
        j % 2 ? p.lime : p.leaf,
        s * (0.59 + 0.074 * j),
        0.487 + 0.172 * j,
        -0.085,
        0.158,
        halo ? 0.451 : 0.253,
        0.155,
        0,
        0,
        -s * (1.35 - j * 0.25),
      );
    if (halo) gem(s * 0.862, 1.295, 0.042, 0.079, p.gold);
  }
  loop(p.gold, 0, 1.776, 0, halo ? 0.683 : 0.343, halo ? 0.567 : 0.273, 0.043);
  return m;
}
function cherry(twins: boolean) {
  const { m, rod, ell, block } = sculpt();
  for (const s of sides) {
    const x = s * 0.448;
    const skin = block(s > 0 ? p.red : p.berry, x, 0.62, 0, 0.435, 0.451, 0.419, 1);
    for (const j of sides) {
      const u = x + j * 0.147;
      ell(p.night, u, 0.624, skin(u, 0.624), 0.038, 0.086, 0.026);
      ell(p.paper, u, 0.657, skin(u, 0.624) + 0.025, 0.017, 0.02, 0.013);
      ell(p.blush, x + j * 0.233, 0.521, skin(x + j * 0.233, 0.521), 0.056, 0.032, 0.025);
      rod(p.bark, [x, 0.492, 0.403], [x + 0.065 * j, 0.522, 0.409], 0.017);
      ell(p.brown, x + 0.159 * j, 0.134, 0.057, 0.102, 0.124, 0.136);
    }
    ell(p.white, x - 0.19, 0.879, 0.283, 0.077, 0.047, 0.031, 0, 0, 0.599);
    rod(p.green, [x, 1, 0], [0, 1.651, 0], 0.035, 0.048);
    ell(p.red, x + s * 0.391, 0.588, 0.034, 0.11, 0.217, 0.105, 0, 0, s * (twins ? -0.926 : 0.304));
    if (twins) {
      for (let j = -1; j <= 1; j++) sprout(m, x + 0.114 * j, 0.991, 0.071, 0.667 * s);
      blossom(m, x + s * 0.221, 1, 0.241, 0.149, p.orange);
      ell(p.red, s * 0.13, 0.458, 0.29, 0.149, 0.096, 0.098);
    }
  }
  sprout(m, 0, 1.582, 0, -1.17);
  return m;
}
function beans(giant: boolean) {
  const { m, ell, head, feet, rod } = sculpt();
  feet(p.green);
  head(p.paper, 0, 0.813, 0.125, 0.606, 0.546, 0.502, giant, 0.003, 1, 0.808);
  ell(p.leaf, 0, 1.147, 0, 0.67, 0.296, 0.575);
  for (let j = 0; j < 13; j++) {
    const a = (tau * j) / 13;
    ell(
      j % 2 ? p.leaf : p.lime,
      0.536 * sin(a),
      1.18 - (giant ? 0.251 : 0.051) * (1 - cos(a)),
      0.448 * cos(a),
      0.195,
      giant ? 0.254 : 0.146,
      0.157,
    );
  }
  for (const s of sides) {
    ell(
      giant ? p.leaf : p.white,
      s * 0.613,
      0.591,
      0.035,
      0.138,
      giant ? 0.331 : 0.193,
      0.152,
      0,
      0,
      s * 0.525,
    );
    rod(p.green, [0, 1.327, 0], [s * (giant ? 0.482 : 0.391), giant ? 1.993 : 1.52, -0.114], 0.133, 0.037);
    for (let i = 0; i < 3; i++)
      ell(p.lime, s * (0.113 + 0.129 * i), 1.379 + (giant ? 0.219 : 0.057) * i, 0.019, 0.117, 0.116, 0.104);
  }
  return m;
}
export const harvest = {
  'hokkaido-ami-melon': () => melon(false),
  'hokkaido-dodeka-melon': () => melon(true),
  'hokkaido-jaga-goron': () => potato(false),
  'hokkaido-jaga-dodon': () => potato(true),
  'yamagata-sakuranboy': () => cherry(false),
  'yamagata-double-cherry': () => cherry(true),
  'fukushima-momorin': () => peach(false),
  'fukushima-akatsuki-momo': () => peach(true),
  'miyagi-zundamaru': () => beans(false),
  'miyagi-zundagon': () => beans(true),
};
