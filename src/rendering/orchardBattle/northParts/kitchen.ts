import { sculpt, p, sides, sin, cos, tau } from '../centralParts/parts';
import { shape } from '../heroShape';

function pot(kind: 'rice' | 'taro' | 'jumbo') {
  const { m, ell, rod, loop, band, head, feet, flame } = sculpt();
  const rice = kind === 'rice',
    jumbo = kind === 'jumbo';
  feet(p.bark, 0.331, 0.916);
  head(rice ? p.tan : p.night, 0, 0.69, 0, 0.74, 0.468, 0.685, rice || jumbo, 0.015, 1, 0.721);
  band(p.slate, 1.011, 0.722, 0.092, 0.77);
  band(p.brown, 1.071, 0.682, 0.031);
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10,
      x = 0.507 * sin(a),
      z = 0.491 * cos(a);
    ell(j % 3 === 0 ? p.cream : j % 3 === 1 ? p.beige : p.brick, x, 1.106, z, 0.156, 0.128, 0.144);
    rod(p.leaf, [x, 1.157, z], [x + 0.028, 1.284, z - 0.041], 0.052);
  }
  for (const s of sides) {
    loop(p.slate, s * 0.748, 0.886, 0, 0.149, 0.115, 0.055, true);
    if (rice) flame(s * 0.412, 0.064, 0.32, 0.11);
  }
  const top = jumbo ? 1.816 : 1.432;
  band(rice ? p.brown : p.slate, top, 0.598, 0.167, 0.226, 0, -0.057);
  band(p.ink, top + 0.139, 0.122, 0.116, 0.148, 0, -0.057);
  if (jumbo) {
    rod(p.tan, [0.794, 0.563, 0], [0.983, 1.464, 0.062], 0.046);
    ell(p.silver, 0.975, 1.541, 0.061, 0.217, 0.228, 0.117);
    ell(p.slate, 0.975, 1.541, 0.131, 0.168, 0.176, 0.053);
  }
  if (rice) {
    rod(p.tan, [0.786, 0.343, 0.056], [1.04, 1.983, 0.075], 0.044);
    rod(p.beige, [0.901, 1.102, 0.07], [1.039, 1.91, 0.076], 0.15);
    for (let j = 0; j < 5; j++) ell(p.tan, 0.914 + j * 0.024, 1.184 + j * 0.139, 0.215, 0.073, 0.035, 0.016);
  }
  return m;
}
function riceStick() {
  const { m, rod, head, ell, flame } = sculpt();
  rod(p.tan, [0, 0, 0], [0, 0.81, 0], 0.066);
  const skin = head(p.beige, 0, 1.021, 0, 0.437, 0.728, 0.408, false, 0.032, 0.842, 0.463);
  for (let j = 0; j < 15; j++) {
    const x = 0.291 * sin(j * 2.871),
      y = j < 8 ? 0.422 + j * 0.043 : 1.329 + (j - 8) * 0.051;
    ell(j % 3 ? p.sand : p.tan, x, y, skin(x, y), 0.076, 0.037, 0.019, 0, 0, j * 0.236);
  }
  for (const s of sides) ell(p.sand, s * 0.459, 0.889, 0, 0.107, 0.199, 0.099, 0, 0, s * 0.457);
  for (let j = -1; j <= 1; j++) flame(j * 0.242, 1.638, 0.033, j ? 0.12 : 0.181);
  return m;
}
function bat(tower: boolean) {
  const { m, ell, rod, band, head } = sculpt();
  const h = tower ? 1.404 : 1;
  for (let j = 0; j < (tower ? 3 : 1); j++) {
    band(p.ink, 0.223 + j * 0.201, 0.243 + j * 0.054, 0.294, 0.448 + j * 0.052);
    band(p.brick, 0.361 + j * 0.201, 0.449 + j * 0.052, 0.038);
  }
  head(p.night, 0, h - 0.308, 0, 0.611, 0.344, 0.561, tower, 0.022, 0.895, 0.71);
  band(p.red, h - 0.025, 0.623, 0.077);
  for (let j = 0; j < (tower ? 10 : 6); j++)
    ell(
      j % 2 ? p.sand : p.beige,
      0,
      h + 0.051 + j * 0.032,
      0,
      0.569 - j * 0.041,
      0.079,
      0.52 - j * 0.044,
      0,
      0,
      0.064 * sin(j),
    );
  m.part(5);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (0.556 + 0.194 * j),
        y = h - 0.247 + 0.096 * j;
      shape(
        m,
        j % 2 ? p.indigo : p.navy,
        [
          [x, y - 0.27, -0.054, 0.012, 0.018],
          [x, y - 0.043, -0.123, 0.169, 0.069],
          [x + s * 0.084, y + 0.216, -0.161, 0.144, 0.057],
          [x + s * 0.196, y + 0.293, -0.144, 0.004, 0.003],
        ],
        true,
      );
      rod(p.night, [x - s * 0.057, y + 0.071, -0.089], [x + s * 0.19, y + 0.287, -0.141], 0.039, 0.028);
    }
  }
  m.part(0);
  if (tower)
    for (const s of sides) {
      rod(p.brick, [-0.482, 1.967, 0.072 + s * 0.059], [0.921, 2.184, 0.071 + s * 0.083], 0.023, 0.041);
      for (let j = 0; j < 3; j++)
        rod(
          p.beige,
          [-0.248 + j * 0.086, 2.008, 0.066 + s * 0.056],
          [-0.229 + j * 0.081, 1.603, 0.089 + s * 0.069],
          0.029,
        );
    }
  return m;
}

function grill(large: boolean) {
  const { m, rod, ell, head, block, flame, feet } = sculpt();
  feet(p.bark);
  const color = large ? p.brick : p.berry;
  const base = large ? 0.762 : 0.398;
  block(p.slate, 0, base, -0.052, 0.611, large ? 0.484 : 0.149, 0.376);
  for (let j = -3; j <= 3; j++) {
    rod(p.silver, [j * 0.155, base + 0.168, 0.371], [j * 0.155, base + 0.168, -0.431], 0.022);
    if (large) flame(j * 0.176, 1.179, -0.198, 0.16 + 0.086 * cos(j));
  }
  const h = large ? 0.799 : 1.089,
    z = large ? 0.408 : 0.091;
  const skin = head(color, 0, h, z, 0.536, 0.561, 0.382, large, 0.016, 0.951, 0.709);
  for (let j = -2; j <= 2; j++) {
    const x = j * 0.144;
    rod(
      p.bark,
      [x - 0.068, h + 0.252, skin(x - 0.068, h + 0.252)],
      [x + 0.061, h + 0.418, skin(x + 0.061, h + 0.418)],
      0.023,
    );
  }
  for (const s of sides) ell(color, 0.541 * s, h - 0.085, z, 0.162, 0.204, 0.114, 0, 0, s * 0.414);
  if (!large) flame(0, 1.524, 0, 0.167);
  return m;
}
function noodles(warehouse: boolean) {
  const { m, head, block, band, ell, feet, rod } = sculpt();
  feet(p.vermilion, 0.23, 0.812);
  if (warehouse) {
    block(p.paper, 0, 0.861, -0.166, 0.67, 0.503, 0.433);
    for (let j = 0; j < 3; j++)
      block(p.slate, 0, 1.343 + j * 0.125, -0.168, 0.776 - 0.195 * j, 0.074, 0.506 - 0.06 * j);
    for (const s of sides) block(p.night, s * 0.395, 0.954, -0.599, 0.132, 0.121, 0.029);
    band(p.paper, 0.426, 0.501, 0.497, 0.788);
    band(p.red, 0.677, 0.784, 0.051);
  }
  const z = warehouse ? 0.348 : 0;
  head(p.gold, 0, 0.879, z, 0.495, 0.501, 0.422, warehouse, 0.014, 0.914);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    for (let j = 0; j < 6; j++) {
      const y = 0.397 + j * 0.158;
      if (cos(a) > 0.131 && j <= 4) continue;
      const r = 0.486 + 0.044 * cos(j * 2.4);
      ell(i % 2 ? p.cream : p.yellow, r * sin(a), y, z + r * cos(a), 0.116, 0.127, 0.114);
    }
  }
  for (const s of sides) {
    rod(p.yellow, [s * 0.409, 0.725, z], [s * 0.617, 0.486, z + 0.071], 0.079);
    for (let i = 0; i < 3; i++)
      ell(p.white, s * (0.176 + 0.063 * sin(i * 2.6)), 1.345 + 0.147 * i, z, 0.066, 0.111, 0.052);
  }
  return m;
}
function iron(hot: boolean) {
  const { m, ell, head, rod, loop, band } = sculpt();
  const iron = hot ? p.brick : p.slate;
  ell(iron, 0, 0.669, -0.138, 0.769, 0.57, 0.699);
  band(iron, 1.175, 0.523, 0.131, 0.234, 0, -0.138);
  ell(p.ink, 0, 1.295, -0.138, 0.108, 0.088, 0.105);
  loop(p.night, 0, 1.174, -0.138, 0.623, 0.603, 0.061, true);
  rod(iron, [-0.577, 0.698, -0.148], [-0.895, 1.046, -0.163], 0.149, 0.108);
  rod(iron, [-0.884, 1.038, -0.163], [-1.063, 1.144, -0.16], 0.111, 0.096);
  if (hot)
    for (let i = 0; i < 4; i++)
      ell(p.paper, -1.039 + 0.073 * sin(i * 2), 1.195 + 0.119 * i, -0.157, 0.102, 0.091, 0.083);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 21; i++) {
      const a = (tau * i) / 21,
        y = 0.598 + 0.166 * j,
        r = Math.sqrt(1 - ((y - 0.669) / 0.57) ** 2);
      ell(hot ? p.orange : p.gray, 0.765 * r * sin(a), y, -0.138 + 0.695 * r * cos(a), 0.045, 0.045, 0.045);
    }
  for (const s of sides)
    for (const j of sides) {
      m.part(j > 0 ? 12 : 11);
      ell(iron, s * 0.488, 0.203, j * 0.362 - 0.095, 0.22, 0.189, 0.23);
      m.part(0);
    }
  head(hot ? p.vermilion : p.gray, 0, 0.469, 0.512, 0.395, 0.339, 0.351, true, 0.027, 0.823, 0.867);
  return m;
}
export const kitchen = {
  'akita-kiritanpon': riceStick,
  'akita-kiritanpo-nabe': () => pot('rice'),
  'yamagata-imoni-nabe': () => pot('taro'),
  'yamagata-jumbo-imoni': () => pot('jumbo'),
  'iwate-wankosobat': () => bat(false),
  'iwate-okawari-bat': () => bat(true),
  'iwate-midboss-tetsubin-game': () => iron(false),
  'iwate-midboss-tetsubin-game.p0': () => iron(true),
  'miyagi-tanyakki': () => grill(false),
  'miyagi-oo-sumibitan': () => grill(true),
  'fukushima-chijiremen': () => noodles(false),
  'fukushima-kura-donburi': () => noodles(true),
};
