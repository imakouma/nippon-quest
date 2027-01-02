import { p, model, body, head, band, ring, pipe, sides, boots, sprout, leaf, circle } from './parts';
import { dragon } from './dragons';

function castella() {
  const m = model();
  boots(m, p.brown, 0.357);
  head(m, p.yellow, [0, 0.865, 0], [0.651, 0.647, 0.505], true, 0.97, 0.251, 1.084, 0.223);
  for (const y of [0.259, 0.577, 1.443])
    body(m, y > 0.4 ? p.ochre : p.brown, [0, y, 0], [0.676, 0.096, 0.521], 0.26);
  body(m, p.gold, [0, 1.534, 0], [0.649, 0.108, 0.52], 0.303);
  body(m, p.amber, [0, 1.665, 0], [0.532, 0.104, 0.424], 0.32);
  m.rod(p.gold, [0, 1.742, 0], [0, 1.818, 0], 0.342);
  for (const s of sides) m.ell(p.orange, s * 0.709, 0.728, 0.027, 0.156, 0.184, 0.141);
  body(m, p.brown, [-0.733, 0.647, 0.29], [0.235, 0.352, 0.084], 0.35);
  for (let k = -1; k < 2; k++)
    body(m, p.sand, [-0.733 + 0.126 * k, 0.647, 0.364], [0.054, 0.284, 0.026], 0.35);
  for (let k = -4; k <= 4; k++) m.ell(p.paper, 0.134 * k, 0.235, 0.519, 0.041, 0.034, 0.028, 0, 0, 0, 7);
  band(m, p.gold, 1.959, 0.464, 0.464, 0.043);
  return m;
}
function loquat(tall: boolean) {
  const m = model();
  boots(m, p.brown, 0.274, 0.838);
  head(m, p.apricot, [0, 0.798, 0], [0.676, 0.658, 0.611], tall, 0.817, 0.224, 0.943);
  m.rod(p.brown, [0, 1.343, 0], [0.074, 1.69, -0.115], 0.056, 0.039);
  for (const s of sides) {
    leaf(m, p.green, [0, 1.418, 0.011], [s * 0.734, 1.182, 0.207], 0.263);
    leaf(m, p.leaf, [0, 1.411, 0.177], [s * 0.36, 1.216, 0.471], 0.182);
    if (tall) {
      pipe(
        m,
        p.brown,
        [
          [0, 1.618, 0],
          [s * 0.362, 1.648, 0.011],
          [s * 0.608, 1.586, 0],
        ],
        0.039,
        0.019,
      );
      for (let i = 0; i < 2; i++)
        m.ell(p.orange, s * (0.327 + 0.227 * i), 1.515, 0.048 + 0.061 * i, 0.128, 0.166, 0.131);
      leaf(m, p.green, [s * 0.292, 1.643, 0], [s * 0.68, 1.84, -0.123], 0.141);
    }
  }
  return m;
}
function island(chain: boolean) {
  const m = model();
  head(m, p.azure, [0, 0.605, 0], [0.715, 0.415, 0.559], chain, 0.648, 0.231, 0.907);
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      m.walkingLeg(i);
      pipe(
        m,
        p.blue,
        [
          [s * 0.423, 0.422, 0.328 - i * 0.256],
          [s * 0.691, 0.317, 0.334 - i * 0.258],
          [s * 0.734, 0.088, 0.39 - i * 0.303],
        ],
        0.082,
        0.027,
      );
    }
    m.part(0);
    const y = chain ? 0.99 : 0.68;
    m.rod(p.azure, [s * 0.531, 0.531, 0.266], [s * 0.862, y - 0.059, 0.34], 0.105, 0.114);
    for (const k of sides)
      m.ell(
        p.azure,
        s * (0.894 + 0.093 * k),
        y,
        0.38,
        0.121,
        chain ? 0.244 : 0.167,
        0.112,
        0,
        0,
        -k * s * 0.414,
      );
  }
  m.ell(p.brown, 0, 0.95, -0.135, 0.769, 0.575, 0.725);
  band(m, p.sand, 0.892, 0.738, 0.723, 0.047, 0, -0.135);
  m.ell(p.leaf, 0, 1.395, -0.13, 0.414, 0.176, 0.402);
  for (const s of chain ? [-1, 0, 1] : [0]) {
    const x = s * 0.531,
      y = s ? 1.46 : 1.711;
    if (s) {
      m.ell(p.tan, x, 1.181, -0.147, 0.307, 0.245, 0.258);
      m.ell(p.green, x, 1.338, -0.147, 0.283, 0.116, 0.215);
    }
    m.rod(p.brown, [x, y - 0.255, -0.175], [x, y, -0.175], 0.048, 0.031);
    for (let i = 0; i < 2; i++) m.ell(p.green, x, y + 0.086 * i, -0.175, 0.205 - 0.053 * i, 0.097, 0.151);
  }
  return m;
}
function riceBowl(tall: boolean) {
  const m = model();
  m.rod(p.navy, [0, 0.122, 0], [0, 0.278, 0], 0.393, 0.443);
  const skin = head(m, p.white, [0, 0.802, 0], [0.698, 0.641, 0.684], tall, 0.861, 0.228, 0.944, 0.722);
  m.rod(p.white, [0, 0.871, 0], [0, 1.263, 0], 0.662, 0.79, 32);
  band(m, p.blue, 1.26, 0.795, 0.795, 0.045);
  m.ell(p.sky, 0, 1.272, 0, 0.756, 0.054, 0.756);
  m.ell(p.paper, 0, 1.286, 0, 0.642, 0.048, 0.642);
  for (const s of sides) {
    m.ell(p.paper, s * 0.699, 0.666, 0.058, 0.184, 0.139, 0.149, 0, 0, s * 0.658);
    ring(m, p.blue, s * 0.735, 0.544, 0.052, 0.159, 0.093, 0.026);
  }
  circle(18, (x, z, a, i) => {
    m.ell(p.azure, x * 0.744, 1.119, z * 0.744, 0.043, 0.09, 0.026, 0.266, a, 0.377);
    if (tall) {
      const y = 0.463 + 0.098 * (i % 2),
        r = skin(0, y);
      m.ell(p.blue, x * r * 1.027, y, z * r, 0.105, 0.041, 0.026, 0, a, 0.379);
    }
  });
  if (tall) {
    band(m, p.gold, 0.407, 0.625, 0.625, 0.038);
    sprout(m, 0, 1.319, 0, 0.587);
  }
  return m;
}
export const nagasaki = {
  'nagasaki-castel-knight': castella,
  'nagasaki-mogikko': () => loquat(false),
  'nagasaki-mogi-tawawa': () => loquat(true),
  'nagasaki-yadoshima': () => island(false),
  'nagasaki-yado-retto': () => island(true),
  'nagasaki-kurawanbou': () => riceBowl(false),
  'nagasaki-kurawan-nushi': () => riceBowl(true),
  'nagasaki-boss-unzen-ryu': () => dragon('nagasaki', false),
  'nagasaki-boss-unzen-ryu.p0': () => dragon('nagasaki', true),
};
