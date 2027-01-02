import { sculpt, p, sides, cos, sin, tau, sprout, blossom } from './parts';
import { shape } from '../heroShape';
function tea() {
  const { m, head, ell, rod, band, feet } = sculpt();
  feet(p.forest);
  ell(p.green, 0, 0.559, 0, 0.463, 0.446, 0.372);
  for (const s of sides) {
    rod(p.red, [s * 0.353, 0.788, 0.24], [-s * 0.312, 0.277, 0.262], 0.046);
    sprout(m, 0, 1.603, 0, s * 1.113);
    ell(p.green, 0.546 * s, 0.671, 0.15, 0.141, 0.291, 0.148, 0, 0, -s * 0.922);
  }
  head(p.leaf, 0, 1.162, 0, 0.583, 0.547, 0.479, true, -0.017, 1.032);
  band(p.paper, 1.461, 0.528, 0.093);
  ell(p.lime, 0, 1.743, 0.023, 0.069, 0.202, 0.079);
  ell(p.brown, -0.639, 0.689, 0.456, 0.301, 0.246, 0.139);
  ell(p.lime, -0.639, 0.847, 0.498, 0.247, 0.079, 0.134);
  rod(p.sand, [0.701, 0.36, 0.294], [0.81, 1.376, 0.198], 0.051);
  for (let i = 0; i < 12; i++)
    rod(
      p.beige,
      [0.798, 0.994, 0.234],
      [0.811 + 0.157 * sin((tau * i) / 12), 1.411, 0.194 + 0.157 * cos((tau * i) / 12)],
      0.022,
      0.012,
    );
  return m;
}
function house(big: boolean) {
  const { m, head, ell, rod, block, talon, surf } = sculpt();
  surf(0.924);
  const y = big ? 1.666 : 1.329;
  block(p.tan, 0, (0.229 + y) / 2, -0.117, 0.692, (y - 0.229) / 2, 0.516);
  block(p.bark, 0, 0.596, 0.393, 0.52, 0.356, 0.071);
  head(p.vermilion, 0, 0.574, 0.47, 0.444, 0.342, 0.301, big, 0.024, 0.784, 0.756);
  for (let i = -3; i <= 3; i++) {
    block(p.brown, i * 0.182, 0.591 + y * 0.302, 0.401, 0.022, 0.127, 0.037);
    if (big) block(p.cream, i * 0.18, 1.34, 0.411, 0.053, 0.092, 0.033);
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      m.walkingLeg(i, 4);
      rod(
        p.brick,
        [0.28 * s, 0.526, 0.127 - 0.108 * i],
        [s * (0.56 + 0.043 * i), 0.208, 0.436 - 0.21 * i],
        0.058,
        0.038,
      );
    }
    m.part(0);
    rod(p.red, [s * 0.359, 0.518, 0.412], [s * 0.826, big ? 1.037 : 0.673, 0.454], 0.098, 0.069);
    talon(s, 0.825, big ? 1.024 : 0.665, 0.453, big ? 1.067 : 0.703);
    for (let i = 0; i < 9; i++)
      rod(
        i % 2 ? p.slate : p.night,
        [0, y + 0.293, 0.539 - i * 0.154],
        [s * 0.833, y - 0.102, 0.539 - i * 0.154],
        0.088,
      );
  }
  if (big) {
    ell(p.brick, 0, y + 0.32, -0.073, 0.322, 0.093, 0.116);
    block(p.paper, 0, y + 0.398, -0.041, 0.164, 0.061, 0.093);
  }
  return m;
}
function pepper(red: boolean) {
  const { m, head, ell, rod, flame } = sculpt();
  const c = red ? p.red : p.green;
  head(c, 0, 1.012, 0, 0.486, 0.592, 0.451, red, 0.009, 0.89, 0.796);
  shape(m, c, [
    [0.096, 0.074, -0.096, 0.003],
    [0.011, 0.214, -0.033, 0.232],
    [-0.086, 0.526, 0, 0.329],
    [0, 0.903, 0, 0.374],
  ]);
  for (let i = 0; i < 6; i++)
    ell(p.forest, 0.27 * sin((i * tau) / 6), 1.489, 0.27 * cos((i * tau) / 6), 0.211, 0.122, 0.176);
  rod(p.forest, [0, 1.46, 0], [0.103, 1.797, 0.011], 0.089, 0.071);
  for (const s of sides) {
    ell(c, 0.504 * s, 0.971, 0.061, 0.211, 0.094, 0.101, 0, 0, 0.466 * s);
    flame(0.329 * s, 1.528, 0.133, red ? 0.152 : 0.098);
  }
  if (red) flame(0.061, 1.745, -0.035, 0.133);
  return m;
}
function crepe(mai: boolean) {
  const { m, head, ell, band, rod } = sculpt();
  head(p.blush, 0, 0.793, 0, 0.601, 0.712, 0.534, mai, 0.067, 0.951, 0.591);
  for (let j = 0; j < 8; j++) {
    const y = 0.263 + 0.159 * j,
      r = 0.601 - 0.011 * (3.5 - j) ** 2;
    if (j === 3 || j === 4) continue;
    band(j % 2 ? p.berry : p.red, y, r + 0.025, 0.057);
  }
  for (const s of sides) {
    shape(
      m,
      p.beige,
      [
        [s * 0.241, 1.369, 0, 0.118],
        [s * 0.442, 1.519, 0, 0.09],
        [s * (mai ? 0.81 : 0.548), mai ? 1.92 : 1.66, 0, 0.016],
      ],
      true,
    );
    if (mai) {
      rod(p.blush, [s * 0.496, 0.796, 0], [s * 0.943, 1.059, 0.189], 0.139, 0.207);
      ell(p.beige, s * 0.951, 1.064, 0.186, 0.102, 0.21, 0.219, 0, 0, 0.53 * s);
      blossom(m, s * 0.456, 0.497, 0.401, 0.076, p.cream);
    }
    ell(p.berry, s * 0.201, 0.706, -0.504, 0.301, 0.188, 0.138, 0, 0, s * 0.428);
  }
  return m;
}
function eggplant(warrior: boolean) {
  const { m, head, ell, rod, band, gem } = sculpt();
  head(p.violet, 0, 0.743, 0, 0.694, 0.728, 0.697, warrior, -0.022, 1.025);
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    ell(p.green, 0.295 * sin(a), 1.335, 0.295 * cos(a), 0.119, 0.122, 0.351, 0.425, a, 0);
  }
  rod(p.forest, [0, 1.392, 0], [0.074, 1.788, -0.05], 0.087, 0.061);
  for (const s of sides) {
    ell(p.azure, s * 0.676, 0.803, 0.092, 0.192, 0.152, 0.234, 0, 0, 0.424 * s);
    if (warrior) {
      rod(p.green, [s * 0.427, 1.331, 0], [s * 0.772, 1.563, 0.04], 0.13, 0.014);
      ell(p.lime, s * 0.698, 1.52, 0.017, 0.095, 0.138, 0.066, 0, 0, -s * 0.776);
    } else gem(0.894 * s, 0.541, 0.111, 0.074, p.sky);
  }
  if (warrior) {
    rod(p.brown, [0.663, 0.311, 0.267], [0.902, 1.309, 0.093], 0.037);
    band(p.tan, 1.388, 0.167, 0.21, 0.176, 0.901, 0.093);
    band(p.sky, 1.497, 0.146, 0.012, 0.146, 0.901, 0.093);
  }
  return m;
}
function maple(gale: boolean) {
  const { m, head, rod } = sculpt();
  function leaf(x: number, y: number, z: number, k: number) {
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.739,
        l = (1 - 0.086 * Math.abs(j)) * k * (gale && Math.abs(j) > 0 ? 1.209 : 1);
      const dx = sin(a) * l,
        dy = cos(a) * l;
      const tipX = x + dx * 1.119,
        tipY = y + dy * 1.119;
      rod(p.cream, [x + dx * 0.37, y + dy * 0.37, z], [tipX, tipY, z], 0.228 * k, 0.002 * k, 10);
      rod(
        p.vermilion,
        [x + dx * 0.344, y + dy * 0.344, z + 0.052 * k],
        [x + dx * 1.052, y + dy * 1.052, z + 0.045 * k],
        0.195 * k,
        0.006 * k,
        12,
      );
      rod(
        p.apricot,
        [x + dx * 0.482, y + dy * 0.482, z + 0.222 * k],
        [x + dx * 0.906, y + dy * 0.906, z + 0.089 * k],
        0.021 * k,
        0.006 * k,
        7,
      );
    }
  }
  leaf(0, 0.917, 0, 1.002);
  head(p.vermilion, 0, 0.918, 0.124, 0.541, 0.434, 0.308, gale, 0.021, 0.872);
  rod(p.brown, [0, 0.81, 0.01], [0.136, 0.062, -0.09], 0.073, 0.033);
  if (gale)
    for (const s of sides) {
      leaf(s * 0.85, 0.367, 0.28, 0.216);
      leaf(s * 0.94, 1.602, -0.249, 0.156);
    }
  return m;
}
function grapes(vine: boolean) {
  const { m, head, ell, rod } = sculpt();
  for (let j = 0; j < 3; j++) {
    const n = 3 + j * 2,
      w = 0.173 + j * 0.144;
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      if (cos(a) > 0.55 && j > 0) continue;
      ell((j + i) % 2 ? p.indigo : p.violet, w * sin(a), 0.292 + j * 0.407, w * cos(a), 0.286, 0.288, 0.29);
    }
  }
  head(p.violet, 0, 0.829, 0.182, 0.479, 0.494, 0.423, vine, 0.011, 0.871);
  rod(p.brown, [0, 1.184, 0], [0.059, 1.727, 0.09], 0.079, 0.043);
  for (const s of sides) {
    sprout(m, 0.026, 1.289, 0, s * (vine ? 1.451 : 1.031));
    if (vine)
      shape(
        m,
        p.brown,
        [
          [0.438 * s, 0.852, 0, 0.058],
          [0.863 * s, 1.055, 0.049, 0.046],
          [0.989 * s, 1.392, 0.031, 0.038],
          [0.816 * s, 1.491, 0, 0.025],
          [0.781 * s, 1.357, 0.016, 0.009],
        ],
        true,
      );
  }
  return m;
}
export const capital = {
  'kyoto-chasenshi': tea,
  'kyoto-funayadokari': () => house(false),
  'kyoto-funaya-don': () => house(true),
  'kyoto-karakunain': () => pepper(false),
  'kyoto-hontoha-karain': () => pepper(true),
  'kyoto-chirimenko': () => crepe(false),
  'kyoto-chirimen-mai': () => crepe(true),
  'osaka-juwanasu': () => eggplant(false),
  'osaka-juwanasu-zamurai': () => eggplant(true),
  'osaka-sakusaku-momiji': () => maple(false),
  'osaka-momiji-fubuki': () => maple(true),
  'osaka-budomaru': () => grapes(false),
  'osaka-fusanari-don': () => grapes(true),
};
