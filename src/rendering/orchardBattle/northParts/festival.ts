import { sculpt, p, sides, sin, cos, tau } from '../centralParts/parts';
import { shape } from '../heroShape';

function fireworks(flower: boolean) {
  const { m, rod, head, feet, ell, gem } = sculpt();
  const colors = [p.yellow, p.red, p.sky, p.lime, p.blush];
  feet(p.night);
  head(flower ? p.indigo : p.navy, 0, 0.731, 0, 0.523, 0.507, 0.492, flower, 0.039, 0.94);
  for (const s of sides)
    ell(p.slate, s * 0.467, 0.625, 0.026, 0.237, 0.089, 0.095, 0, 0, s * (flower ? 0.891 : -0.563));
  if (flower) {
    for (let j = 0; j < 22; j++) {
      const a = (tau * j) / 22,
        r = j % 2 ? 1.099 : 0.933;
      const c = colors[j % 5]!;
      rod(
        c,
        [0.276 * sin(a), 0.825 + 0.276 * cos(a), -0.266],
        [r * sin(a), 0.825 + r * cos(a), -0.311],
        0.021,
        0.045,
      );
      gem(r * sin(a), 0.825 + r * cos(a), -0.311, 0.084, c);
      ell(p.cream, 0.719 * sin(a), 0.825 + 0.719 * cos(a), -0.292, 0.044, 0.048, 0.045);
    }
  } else {
    rod(p.brown, [0, 1.183, 0], [0.167, 1.484, 0], 0.044);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      rod(
        j % 2 ? p.orange : p.yellow,
        [0.167, 1.484, 0],
        [0.167 + 0.211 * sin(a), 1.484 + 0.211 * cos(a), 0],
        0.061,
        0.004,
      );
    }
  }
  return m;
}
function lanterns() {
  const { m, ell, head, feet, rod, block, band } = sculpt();
  feet(p.night, 0.227, 0.732);
  block(p.navy, 0, 0.593, 0, 0.319, 0.361, 0.235, 0.599);
  head(p.beige, 0, 1.189, 0.057, 0.384, 0.345, 0.346, false, 0, 0.78);
  band(p.white, 1.363, 0.368, 0.091, 0.342, 0, 0.057);
  ell(p.ink, 0, 1.468, 0.03, 0.333, 0.112, 0.276);
  for (const s of sides) {
    m.part(13);
    rod(p.blue, [s * 0.22, 0.79, 0], [s * 0.586, 1.007, 0.134], 0.118);
    m.part(14);
    ell(p.beige, s * 0.607, 1.028, 0.152, 0.106, 0.112, 0.102);
    m.part(0);
    rod(p.white, [s * 0.205, 0.893, 0.216], [s * 0.034, 0.583, 0.24], 0.028);
  }
  m.part(17);
  rod(p.brown, [0.656, 0.128, 0.179], [0.306, 2.719, 0.071], 0.028);
  for (let i = 0; i < 3; i++) {
    const h = 1.946 + i * 0.298;
    rod(p.tan, [-0.748 + 0.15 * i, h, 0.097], [1.24 - 0.09 * i, h, 0.097], 0.022);
    for (let j = -3 + i; j <= 3 - i; j++) {
      const x = 0.243 + 0.286 * j;
      ell(j % 2 ? p.orange : p.cream, x, h - 0.141, 0.111, 0.112, 0.137, 0.107);
      for (const s of sides) band(p.brick, h - 0.141 + s * 0.112, 0.069, 0.034, 0.072, x, 0.111);
      ell(p.red, x, h - 0.148, 0.211, 0.041, 0.043, 0.024);
    }
  }
  m.part(0);
  return m;
}
function demon(angry: boolean) {
  const { m, head, rod, ell, feet, crown, band, flame } = sculpt();
  feet(p.brown, 0.362, 1.141);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    rod(
      i % 2 ? p.sand : p.tan,
      [0.66 * sin(a), 0.267, 0.54 * cos(a)],
      [0.38 * sin(a), 1.204, 0.349 * cos(a)],
      0.094,
      0.057,
    );
    ell(
      angry ? p.orange : p.paper,
      0.586 * sin(a),
      1.617 + 0.508 * cos(a),
      -0.117,
      0.154,
      angry ? 0.423 : 0.274,
      0.226,
      0,
      0,
      -a,
    );
  }
  head(angry ? p.vermilion : p.red, 0, 1.601, 0.093, 0.589, 0.506, 0.519, true, 0.037, 1.15, 0.752);
  for (const s of sides) {
    rod(p.cream, [s * 0.331, 2.008, 0.058], [s * 0.467, 2.474, -0.098], 0.117, 0.007);
    rod(p.paper, [s * 0.219, 1.249, 0.536], [s * 0.272, 1.513, 0.611], 0.066, 0.005);
    ell(p.gold, s * 0.241, 1.614, 0.583, 0.055, 0.051, 0.023);
    m.part(13);
    rod(p.brick, [s * 0.437, 1.033, 0.047], [s * 0.781, 1.147 + s * 0.225, 0.171], 0.175, 0.116);
    m.part(14);
    ell(p.red, s * 0.763, 1.147 + s * 0.225, 0.2, 0.156, 0.155, 0.135);
    m.part(0);
    if (angry) for (let j = 0; j < 4; j++) flame(s * (0.488 + j * 0.149), 0.461 + j * 0.327, -0.25, 0.168);
  }
  crown(2.133, 0.861);
  ell(p.brick, 0, 1.502, 0.617, 0.134, 0.093, 0.062);
  m.part(14);
  rod(p.red, [-0.789, 0.963, 0.219], [-1.103, 1.018, 0.367], 0.075, 0.044);
  band(p.tan, 1.624, 0.212, 0.378, 0.253, 0.932, 0.174);
  for (const y of [1.503, 1.761]) band(p.bark, y, 0.249, 0.033, 0.251, 0.932, 0.174);
  m.part(0);
  return m;
}
function shogun(light: boolean) {
  const { m, head, block, feet, ell, rod, gem } = sculpt();
  const trim = light ? p.ice : p.gold;
  feet(p.ink, 0.337, 0.96);
  block(p.night, 0, 0.869, 0, 0.481, 0.563, 0.338);
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      block(j % 2 ? p.navy : p.denim, s * (0.282 - j * 0.026), 0.302 + j * 0.114, 0, 0.282, 0.069, 0.411);
      m.part(13);
      block(p.night, s * (0.661 - j * 0.027), 0.859 + j * 0.121, 0.005, 0.22, 0.082, 0.361);
      block(trim, s * (0.661 - j * 0.027), 0.837 + j * 0.121, 0.365, 0.206, 0.015, 0.017);
      m.part(0);
    }
    m.part(14);
    ell(p.ink, s * 0.65, 0.711, 0.226, 0.164, 0.182, 0.167);
    m.part(0);
    rod(p.berry, [s * 0.355, 1.196, 0.343], [s * 0.072, 0.737, 0.351], 0.048);
    if (light)
      for (let j = 0; j < 4; j++) gem(s * (0.932 + 0.077 * sin(j)), 0.557 + 0.427 * j, 0.067, 0.066, p.cream);
  }
  head(p.ink, 0, 1.561, 0.06, 0.458, 0.374, 0.421, true, 0.012, 1);
  ell(p.night, 0, 1.803, 0, 0.574, 0.333, 0.542);
  ell(p.slate, 0, 1.765, 0, 0.661, 0.086, 0.547);
  for (const s of sides)
    shape(
      m,
      trim,
      [
        [0, 1.871, 0.526, 0.104, 0.064],
        [s * 0.361, 1.896, 0.491, 0.088, 0.052],
        [s * 0.643, 2.034, 0.422, 0.056, 0.041],
        [s * 0.883, 2.336, 0.31, 0.003],
      ],
      true,
    );
  gem(0, 1.859, 0.583, 0.109, p.red);
  m.part(14);
  rod(p.bark, [0.661, 0.582, 0.263], [0.848, 1.071, 0.237], 0.046);
  rod(trim, [0.702, 1.129, 0.231], [1.006, 1.015, 0.197], 0.032);
  rod(p.cloud, [0.854, 1.081, 0.229], [1.268, 2.116, 0.073], 0.069, 0.011, 5);
  m.part(0);
  return m;
}
export const festival = {
  'akita-hanabii': () => fireworks(false),
  'akita-oodama-hanabi': () => fireworks(true),
  'akita-midboss-kanto-man': lanterns,
  'akita-boss-namahage-ou': () => demon(false),
  'akita-boss-namahage-ou.p0': () => demon(true),
  'miyagi-boss-mikazuki-shogun': () => shogun(false),
  'miyagi-boss-mikazuki-shogun.p0': () => shogun(true),
};
