import { NQ as p } from '../../palette';
import { body, face, sides } from '../aomoriParts';
import { model, type Model } from '../geometry';
import { shape } from '../heroShape';
import { gem, lathe, tassel, tile } from './parts';
import { court } from './court';

const uniforms = {
  'toyama-lastboss-sassa-narimasa': [p.azure, p.navy, p.ice, 'peaks'],
  'ishikawa-lastboss-maeda-toshiie': [p.paper, p.silver, p.gold, 'cap'],
  'gifu-lastboss-saito-dosan': [p.green, p.night, p.gold, 'stripes'],
  'aichi-lastboss-oda-nobunaga': [p.slate, p.night, p.silver, 'sun'],
  'mie-lastboss-todo-takatora': [p.denim, p.navy, p.ochre, 'fan'],
  'shiga-lastboss-ii-naosuke': [p.vermilion, p.brick, p.gold, 'rabbit'],
  'osaka-lastboss-toyotomi-hideyoshi': [p.gold, p.brown, p.cream, 'rays'],
  'hyogo-lastboss-ikeda-terumasa': [p.cloud, p.gray, p.ochre, 'butterfly'],
  'wakayama-lastboss-tokugawa-yoshimune': [p.green, p.forest, p.gold, 'moon'],
  'okayama-lastboss-ikeda-mitsumasa': [p.violet, p.indigo, p.gold, 'swallowtail'],
  'hiroshima-lastboss-mouri-motonari': [p.leaf, p.green, p.gold, 'trinity'],
  'tokushima-lastboss-hachisuka-iemasa': [p.indigo, p.navy, p.yellow, 'horns'],
  'ehime-lastboss-murakami-takeyoshi': [p.azure, p.blue, p.yellow, 'anchor'],
  'fukuoka-lastboss-kuroda-kanbei': [p.slate, p.night, p.brick, 'bowl'],
  'saga-lastboss-nabeshima-naomasa': [p.blue, p.navy, p.gold, 'crescent'],
  'kumamoto-lastboss-kato-kiyomasa': [p.slate, p.night, p.silver, 'spire'],
} as const;
type Crest = (typeof uniforms)[keyof typeof uniforms][3];

function helmet(m: Model, crest: Crest | 'plain', base: string, trim: string) {
  const metal = crest === 'rabbit' ? p.brick : base;
  const cone = crest === 'cap' || crest === 'spire';
  lathe(
    m,
    cone && crest === 'cap' ? p.gold : metal,
    [
      [1.685, 0.38],
      [1.77, 0.367],
      [cone ? 2.09 : 1.94, cone ? 0.09 : 0.21],
      [cone ? 2.12 : 1.99, 0.001],
    ],
    0.98,
  );
  lathe(
    m,
    trim,
    [
      [1.691, 0.38],
      [1.713, 0.407],
      [1.745, 0.39],
    ],
    1,
  );
  m.ell(metal, 0, 1.691, 0.309, 0.391, 0.038, 0.213, -0.045);
  m.ell(p.gold, 0, 1.708, 0.328, 0.355, 0.027, 0.187);
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (0.344 + j * 0.022),
        y = 1.606 - 0.103 * j;
      m.ell(metal, x, y, -0.045, 0.098, 0.122, 0.32, 0, 0, s * 0.26);
      m.ell(trim, x, y - 0.033, -0.045, 0.104, 0.031, 0.307, 0, 0, s * 0.27);
      m.ell(p.gold, x, y, 0.26, 0.021, 0.021, 0.016);
    }
  }
  if (crest === 'plain') return;
  if (crest === 'bowl') {
    lathe(
      m,
      p.brick,
      [
        [1.68, 0.001],
        [1.69, 0.57],
        [1.73, 0.532],
        [1.956, 0.245],
        [1.98, 0.001],
      ],
      1,
      0,
      0,
      12,
    );
    lathe(m, p.gold, [
      [1.675, 0.57],
      [1.695, 0.58],
      [1.703, 0.562],
    ]);
    m.ell(p.gold, 0, 1.98, 0, 0.091, 0.072, 0.091);
    return;
  }
  if (crest === 'cap' || crest === 'spire') {
    m.ell(trim, 0, 1.775, 0.358, 0.155, 0.065, 0.062);
    if (crest === 'spire') gem(m, 0, 1.806, 0.389, 0.054, p.ochre);
    return;
  }
  if (crest === 'stripes') {
    for (let i = 0; i < 3; i++)
      lathe(
        m,
        i === 1 ? p.azure : p.ice,
        [
          [1.798 + i * 0.068, 0.358 - i * 0.072],
          [1.846 + i * 0.068, 0.312 - i * 0.075],
        ],
        1,
      );
    tile(m, p.gold, 0, 1.859, 0.33, 0.044, 0.163, 0.048);
    return;
  }
  if (crest === 'sun' || crest === 'peaks') {
    m.ell(p.gold, 0, 1.882, 0.349, 0.209, 0.209, 0.062, 0, 0, 0, crest === 'sun' ? 12 : 5);
    if (crest === 'sun') gem(m, 0, 1.877, 0.404, 0.115);
    else
      for (const s of sides)
        m.rod(p.gold, [s * 0.124, 1.78, 0.324], [s * 0.325, 2.029, 0.314], 0.112, 0.003, 5);
    return;
  }
  if (crest === 'fan') {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.31;
      m.rod(
        p.gold,
        [0, 1.752, 0.38],
        [0.485 * Math.sin(a), 1.754 + 0.339 * Math.cos(a), 0.341],
        0.032,
        0.086,
        6,
      );
    }
    gem(m, 0, 1.796, 0.406, 0.06, p.cream);
    return;
  }
  if (crest === 'trinity') {
    for (const x of [-1, 0, 1])
      m.ell(p.gold, x * 0.146, 1.869 + 0.135 * (1 - Math.abs(x)), 0.371, 0.088, 0.088, 0.042);
    tile(m, p.gold, 0, 1.767, 0.411, 0.268, 0.025, 0.028);
  }
  if (crest === 'rays') {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.274;
      m.rod(
        i % 2 ? p.ochre : p.gold,
        [0, 1.748, 0.38],
        [0.55 * Math.sin(a), 1.763 + 0.44 * Math.cos(a), 0.34],
        0.041,
        0.003,
        6,
      );
    }
    gem(m, 0, 1.857, 0.405, 0.101);
  }
  for (const s of sides) {
    if (crest === 'butterfly' || crest === 'swallowtail') {
      for (let j = 0; j < 2; j++) {
        const x = s * (0.274 + 0.074 * j),
          y = 1.866 + 0.113 * j;
        m.ell(p.gold, x, y, 0.334, 0.201, 0.096, 0.047, 0, s * 0.27, s * (j ? 0.63 : -0.15));
        m.ell(crest === 'butterfly' ? p.orange : p.berry, x * 1.17, y + 0.009, 0.377, 0.035, 0.033, 0.014);
      }
      m.rod(p.ink, [0, 1.799, 0.416], [0.081 * s, 2.077, 0.362], 0.023, 0.009);
      if (crest === 'swallowtail') m.ell(p.gold, 0.34 * s, 1.81, 0.389, 0.044, 0.112, 0.034, 0, 0, s * 0.68);
    } else if (crest === 'rabbit') {
      m.ell(p.gold, s * 0.167, 1.953, 0.348, 0.081, 0.278, 0.054, 0, 0, -s * 0.354);
      m.ell(p.apricot, s * 0.171, 1.974, 0.392, 0.035, 0.16, 0.012, 0, 0, -s * 0.354);
    } else if (crest === 'anchor') {
      shape(
        m,
        p.gold,
        [
          [0, 1.79, 0.378, 0.049],
          [s * 0.267, 1.896, 0.395, 0.058],
          [s * 0.482, 1.905, 0.368, 0.046],
          [s * 0.603, 2.067, 0.322, 0.004],
        ],
        true,
        10,
      );
      m.ell(p.gold, s * 0.298, 1.932, 0.395, 0.055, 0.072, 0.044);
    } else if (crest === 'horns' || crest === 'moon' || crest === 'crescent') {
      const thick = crest === 'crescent' ? 0.101 : 0.047;
      shape(
        m,
        p.gold,
        [
          [0, 1.815, 0.365, thick],
          [s * 0.217, 1.838, 0.38, thick * 0.9],
          [s * 0.37, 1.94, 0.348, 0.045],
          [s * 0.506, 2.105, 0.32, 0.004],
        ],
        true,
        10,
      );
      if (crest === 'moon') tassel(m, s * 0.481, 2.042, 0.33, p.gold);
      if (crest === 'horns') m.ell(p.cream, s * 0.109, 1.892, 0.37, 0.083, 0.078, 0.056);
    }
  }
}
export function captain(armor: string, dark: string, trim: string, crest: Crest | 'plain' | 'hood') {
  const m = model();
  const skin = body(m, p.skinLight, [0, 1.532, 0.011], [0.325, 0.31, 0.299], 0.8);
  face(m, skin, 1.536, 0.13, 0.59, 'stern');
  m.ell(p.hairBlack, 0, 1.528, -0.114, 0.355, 0.332, 0.293);
  if (['sun', 'stripes', 'rabbit', 'trinity', 'anchor', 'spire'].includes(crest)) {
    for (const s of sides) m.ell(p.hairBrown, s * 0.069, 1.466, 0.304, 0.091, 0.027, 0.023, 0, 0, -s * 0.21);
    m.ell(p.hairBrown, 0, 1.317, 0.259, 0.064, 0.079, 0.035);
  }
  if (crest !== 'hood') helmet(m, crest, dark, trim);
  tile(m, dark, 0, 0.934, 0, 0.326, 0.381, 0.227, 0.54);
  for (let j = 0; j < 3; j++) {
    const y = 0.852 + j * 0.153;
    tile(m, armor, 0, y, 0, 0.329 + j * 0.019, 0.079, 0.251, 0.48);
    tile(m, trim, 0, y - 0.062, 0, 0.332 + j * 0.019, 0.016, 0.253, 0.5);
  }
  tile(m, p.red, 0, 0.715, 0, 0.334, 0.062, 0.251);
  gem(m, 0, 0.717, 0.249, 0.049, p.gold);
  for (const s of sides) {
    m.part(0);
    m.rod(p.red, [s * 0.232, 1.196, 0.219], [s * 0.043, 1.055, 0.263], 0.019);
    m.part(13);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.443 + j * 0.016),
        y = 1.158 - j * 0.125;
      tile(m, armor, x, y, 0, 0.125, 0.096, 0.197, 0.4);
      tile(m, trim, x, y - 0.072, 0, 0.13, 0.022, 0.2, 0.47);
      for (const a of sides) m.ell(p.gold, x + 0.071 * a, y + 0.022, 0.189, 0.017, 0.017, 0.019);
    }
    m.part(14);
    m.rod(dark, [s * 0.476, 0.905, 0], [s * 0.485, 0.69, 0.084], 0.094, 0.08);
    m.ell(p.skinLight, s * 0.485, 0.653, 0.115, 0.084, 0.097, 0.094);
    m.part(11);
    m.rod(dark, [s * 0.173, 0.584, 0], [s * 0.228, 0.108, 0.01], 0.117, 0.091);
    m.ell(armor, s * 0.217, 0.273, 0.061, 0.106, 0.176, 0.071);
    tile(m, p.night, s * 0.237, 0.085, 0.05, 0.139, 0.085, 0.19, 0.6);
    tile(m, trim, s * 0.237, 0.038, 0.052, 0.14, 0.017, 0.195, 0.6);
  }
  m.part(0);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 0.2;
    for (let j = 0; j < 3; j++) {
      const r = 0.338 + j * 0.033,
        x = r * Math.sin(a),
        z = r * 0.75 * Math.cos(a),
        y = 0.618 - j * 0.089;
      m.ell(j === 1 ? dark : armor, x, y, z, 0.133, 0.086, 0.057, -0.17, a, 0, 10);
      m.ell(j === 2 ? trim : dark, x, y - 0.041, z, 0.134, 0.022, 0.063, 0, a, 0, 10);
    }
  }
  if (['cap', 'trinity', 'horns', 'crescent'].includes(crest)) {
    m.part(17);
    m.rod(p.bark, [0.547, 0.24, 0.19], [0.547, 1.697, 0.188], 0.031);
    for (const y of [0.29, 1.461]) m.ell(p.gold, 0.547, y, 0.189, 0.051, 0.066, 0.051);
    gem(m, 0.547, 1.747, 0.195, crest === 'cap' ? 0.057 : 0.102, crest === 'cap' ? p.silver : p.red);
  }
  m.part(0);
  return m;
}
export function westernLeader(id: string) {
  if (!id.includes('-lastboss-')) return;
  if (!Object.hasOwn(uniforms, id)) return court(id);
  const [a, b, c, d] = uniforms[id as keyof typeof uniforms];
  return captain(a, b, c, d);
}
