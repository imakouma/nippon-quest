import { p, sides, sin, cos, tau, sculpt, blossom, sprout } from '../centralParts/parts';
import { plumage } from './parts';

function nemophila(royal: boolean) {
  const { m, ell, head, feet, rod, crown } = sculpt();
  feet(p.gold, 0.18, 0.64);
  ell(p.azure, 0, 0.61, 0, 0.42, 0.46, 0.36);
  ell(p.ice, 0, 0.546, 0.21, 0.342, 0.32, 0.193);
  plumage(m, p.sky, p.azure, 0.79, royal ? 1 : 0.68, royal);
  head(p.ice, 0, 1.095, 0.05, 0.522, 0.492, 0.443, royal, 0.016, 0.86);
  rod(p.orange, [0, 1, 0.468], [0, 0.926, 0.68], 0.101, 0.005);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    ell(i % 2 ? p.sky : p.azure, 0.32 * sin(a), 1.48, 0.31 * cos(a), 0.218, 0.115, 0.32, 0, a);
  }
  blossom(m, 0, 1.557, 0.338, 0.221, p.azure);
  if (royal) {
    crown(1.608, 0.884);
    for (const s of sides) blossom(m, s * 0.324, 1.502, 0.315, 0.145, p.sky);
  }
  return m;
}

function straw(guard: boolean) {
  const { m, ell, rod, head, band, feet, loop } = sculpt();
  feet(p.brown);
  head(p.tan, 0, 0.856, 0.078, 0.48, 0.617, 0.449, guard, 0.075, 0.88);
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20,
      x = sin(a),
      z = cos(a),
      h = cos(a) > 0.64 ? 0.594 : 1.397;
    rod(i % 2 ? p.sand : p.ochre, [x * 0.365, 0.174, z * 0.392], [x * 0.5, h, z * 0.544], 0.091, 0.094);
  }
  for (const y of [0.276, 0.49]) band(p.brown, y, 0.524, 0.066);
  for (const s of sides) {
    rod(p.brown, [s * 0.36, 0.75, 0], [s * 0.69, 0.54, 0.26], 0.093);
    ell(p.amber, s * 0.69, 0.54, 0.26, 0.156, 0.154, 0.129);
    loop(p.cream, s * 0.659, 0.79, 0.347, 0.128, 0.274, 0.017, true);
    if (guard) {
      ell(p.sand, s * 0.605, 0.857, 0, 0.31, 0.169, 0.285);
      rod(p.gold, [s * 0.156, 1.434, 0.41], [s * 0.495, 1.78, 0.15], 0.089, 0.003);
    }
  }
  if (guard) {
    ell(p.brown, 0, 1.377, 0, 0.683, 0.229, 0.652);
    band(p.gold, 1.379, 0.689, 0.055);
  } else {
    for (let j = -1; j <= 1; j++)
      ell(p.amber, 0.17 * j, 1.416 + 0.085 * cos(j * 2), 0, 0.137, 0.17, 0.135, 0, 0, -0.53 * j);
  }
  return m;
}

function lotus(helm: boolean) {
  const { m, ell, head, feet, rod } = sculpt();
  feet(p.tan, 0.241);
  const skin = head(p.beige, 0, 0.834, 0, 0.727, 0.721, 0.384, helm, 0.024, 0.89, 0.852);
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 9,
      x = 0.52 * sin(a),
      y = 0.834 + 0.52 * cos(a);
    for (const s of sides) {
      const z = skin(x, y) * s;
      ell(p.sand, x, y, z, 0.114, 0.134, 0.034, 0, 0, -a);
      ell(p.brown, x, y, z + 0.018 * s, 0.091, 0.108, 0.033, 0, 0, -a);
    }
  }
  for (const s of sides) {
    sprout(m, s * 0.057, 1.397, 0, s);
    ell(p.sand, s * 0.723, 0.737, 0, 0.12, 0.216, 0.108, 0, 0, -s * 0.594);
  }
  if (helm) {
    ell(p.green, 0, 1.398, 0, 0.806, 0.171, 0.666);
    for (let j = 0; j < 11; j++) {
      const a = (j * tau) / 11;
      ell(p.leaf, 0.518 * sin(a), 1.386, 0.52 * cos(a), 0.21, 0.107, 0.402, 0, a);
      rod(p.lime, [0, 1.569, 0], [0.74 * sin(a), 1.467, 0.74 * cos(a)], 0.019);
    }
    blossom(m, 0, 1.61, 0.538, 0.219, p.blush);
  }
  return m;
}

function sailfish(boat: boolean) {
  const { m, head, rod, ell, surf } = sculpt();
  surf(0.931);
  ell(p.azure, 0, 0.668, -0.165, 0.817, 0.378, 0.379);
  head(p.ice, 0, 0.616, 0.076, 0.71, 0.365, 0.39, boat, 0.028, 0.892);
  const height = boat ? 1.97 : 1.633;
  for (const s of sides) {
    ell(p.blue, s * 0.714, 0.564, 0.038, 0.297, 0.093, 0.161, 0, 0, -0.494 * s);
    ell(p.sky, 0.708 + s * 0.114, 0.944, -0.232, 0.102, 0.268, 0.078, 0, 0, -0.52 * s);
  }
  rod(p.brown, [0, 0.927, 0], [0, height, 0], 0.035);
  const w = boat ? 0.726 : 0.442;
  for (let j = -3; j <= 3; j++) {
    const x = (w * j) / 3;
    ell(p.white, x, (height + 0.95) / 2, 0.04 + 0.12 * cos(j * 0.438), w * 0.215, (height - 0.95) / 2, 0.092);
  }
  for (const y of [0.973, height - 0.053]) rod(p.tan, [-w - 0.08, y, 0.05], [w + 0.08, y, 0.05], 0.042);
  if (boat)
    for (const s of sides) rod(p.cream, [s * w, height - 0.063, 0.056], [s * 0.741, 0.698, 0.19], 0.016);
  return m;
}

function herald() {
  const { m, ell, head, crown, rod } = sculpt();
  rod(p.brown, [-0.975, 0.12, 0.137], [0.976, 0.215, 0.039], 0.09, 0.045);
  plumage(m, p.leaf, p.forest, 0.951, 1.06, true);
  ell(p.green, 0, 0.751, 0, 0.479, 0.603, 0.431);
  ell(p.beige, 0, 0.638, 0.227, 0.378, 0.371, 0.257);
  head(p.leaf, 0, 1.322, 0.088, 0.509, 0.434, 0.441, true, 0.052, 0.933);
  rod(p.bark, [0, 1.266, 0.48], [0, 1.117, 0.824], 0.122, 0.006);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) ell(p.orange, s * (0.12 + 0.064 * j), 0.213, 0.141, 0.029, 0.104, 0.118);
    blossom(m, s * 0.716, 0.24, 0.116, 0.162, p.blush);
    blossom(m, s * 0.841, 0.124, 0.133, 0.111, p.white);
  }
  crown(1.765, 0.89);
  return m;
}

function toad(lake: boolean) {
  const { m, ell, rod, block, crown, gem, surf } = sculpt();
  if (lake) surf(1.118);
  const skin = lake ? p.teal : p.green;
  ell(skin, 0, 0.789, 0, 0.859, 0.657, 0.781);
  ell(p.sprout, 0, 0.571, 0.383, 0.69, 0.453, 0.5);
  ell(skin, 0, 1.19, 0.189, 0.88, 0.512, 0.721);
  block(p.night, 0, 1.037, 0.875, 0.538, 0.122, 0.074, 0.76);
  for (const s of sides) {
    const h = s < 0 ? 2.059 : 1.934;
    rod(lake ? p.azure : p.brown, [s * 0.5, 0.921, -0.429], [s * 0.551, h, -0.494], 0.668, 0.033, 8);
    rod(
      lake ? p.ice : p.leaf,
      [s * 0.541, h - 0.322, -0.476],
      [s * 0.551, h + 0.026, -0.494],
      0.234,
      0.016,
      8,
    );
    ell(skin, 0.495 * s, 1.463, 0.58, 0.286, 0.292, 0.254);
    ell(p.gold, 0.478 * s, 1.451, 0.81, 0.155, 0.087, 0.048, 0, 0, 0.226 * s);
    ell(p.ink, 0.474 * s, 1.442, 0.851, 0.032, 0.082, 0.02);
    rod(p.paper, [0.382 * s, 1.157, 0.951], [s * 0.349, 1.016, 0.978], 0.072, 0.003);
    ell(skin, 0.757 * s, 0.454, -0.13, 0.417, 0.404, 0.4);
    ell(skin, 0.696 * s, 0.52, 0.467, 0.174, 0.395, 0.201, 0, 0, 0.28 * s);
    for (let j = 0; j < 3; j++) ell(p.leaf, s * (0.61 + 0.127 * j), 0.229, 0.626, 0.078, 0.076, 0.215);
    for (let j = 0; j < 4; j++)
      ell(p.gold, s * (0.12 + 0.12 * j), 0.623 + 0.063 * j, 0.874 - j * 0.049, 0.08, 0.076, 0.058);
  }
  gem(0, 0.554, 0.891, 0.146, lake ? p.sky : p.red);
  crown(1.698, 1.1, 0.311);
  return m;
}

export const ibaraki = {
  'ibaraki-nemofin': () => nemophila(false),
  'ibaraki-aozora-hime': () => nemophila(true),
  'ibaraki-natton': () => straw(false),
  'ibaraki-warazuto-musha': () => straw(true),
  'ibaraki-renkonta': () => lotus(false),
  'ibaraki-hasu-kabuto': () => lotus(true),
  'ibaraki-hobikin': () => sailfish(false),
  'ibaraki-hobiki-maru': () => sailfish(true),
  'ibaraki-midboss-harutsuge-dori': herald,
  'ibaraki-boss-tsukuba-gama-o': () => toad(false),
  'ibaraki-boss-tsukuba-gama-o.p0': () => toad(true),
};
