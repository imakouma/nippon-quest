import { Model, colors as p, cone, flower, ring, sides, turn } from './miniature';
import { itemModel } from './items';

type Relief =
  | 'peaks'
  | 'surf'
  | 'keep'
  | 'gate'
  | 'city'
  | 'baths'
  | 'forest'
  | 'sunrise'
  | 'stars'
  | 'bridge'
  | 'festival'
  | 'fruit';
/** Relief, enamel, local speciality. Keep the frameless silhouette of the collection crests. */
const sets: Record<string, [Relief, number, string]> = {
  hokkaido: ['peaks', p.sky, 'yubari-melon'],
  aomori: ['sunrise', p.green, 'ringo'],
  iwate: ['peaks', p.green, 'nanbu-tekki'],
  akita: ['festival', p.red, 'kiritanpo'],
  miyagi: ['keep', p.navy, 'zunda'],
  yamagata: ['fruit', p.berry, 'sakuranbo'],
  fukushima: ['keep', p.brick, 'akabeko'],
  ibaraki: ['forest', p.lime, 'natto'],
  tochigi: ['forest', p.green, 'tochigi-ichigo'],
  gunma: ['baths', p.vermilion, 'takasaki-daruma'],
  saitama: ['city', p.apricot, 'soka-senbei'],
  chiba: ['surf', p.azure, 'rakkasei'],
  tokyo: ['city', p.violet, 'edo-kiriko'],
  kanagawa: ['bridge', p.navy, 'misaki-maguro'],
  niigata: ['peaks', p.ice, 'uonuma-okome'],
  toyama: ['surf', p.blue, 'hotaruika'],
  ishikawa: ['forest', p.teal, 'kutaniyaki'],
  fukui: ['peaks', p.teal, 'sabae-megane'],
  yamanashi: ['sunrise', p.indigo, 'budou'],
  nagano: ['peaks', p.azure, 'shinshu-ringo'],
  gifu: ['city', p.brick, 'hidagyu'],
  shizuoka: ['baths', p.teal, 'shizuoka-cha'],
  aichi: ['keep', p.gold, 'setoyaki'],
  mie: ['stars', p.indigo, 'akoya-no-shinju'],
  shiga: ['surf', p.aqua, 'funazushi'],
  kyoto: ['gate', p.red, 'ujicha'],
  osaka: ['festival', p.gold, 'takoyaki'],
  hyogo: ['keep', p.silver, 'awaji-tamanegi'],
  nara: ['gate', p.brown, 'narafude'],
  wakayama: ['forest', p.forest, 'nanko-ume'],
  tottori: ['surf', p.sand, 'nijisseiki-nashi'],
  shimane: ['stars', p.violet, 'shinjiko-shijimi'],
  okayama: ['keep', p.blush, 'okayama-hakuto'],
  hiroshima: ['gate', p.vermilion, 'setoda-lemon'],
  yamaguchi: ['bridge', p.azure, 'shimonoseki-fugu'],
  tokushima: ['bridge', p.teal, 'sudachi'],
  kagawa: ['surf', p.teal, 'sanuki-udon'],
  ehime: ['fruit', p.orange, 'ehime-mikan'],
  kochi: ['surf', p.indigo, 'katsuo-tataki'],
  fukuoka: ['festival', p.berry, 'hakata-ramen'],
  saga: ['surf', p.sky, 'aritayaki'],
  nagasaki: ['bridge', p.berry, 'castella'],
  kumamoto: ['sunrise', p.brick, 'kumamoto-suika'],
  oita: ['baths', p.sky, 'kabosu'],
  miyazaki: ['city', p.yellow, 'miyazaki-mango'],
  kagoshima: ['sunrise', p.slate, 'sakurajima-daikon'],
  okinawa: ['fruit', p.aqua, 'okinawa-pineapple'],
};

function relief(m: Model, kind: Relief, color: number) {
  m.oval(p.gold, 0, 1.63, -0.49, 1.36, 1.36, 0.31);
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.421;
    m.part(
      cone,
      p.gold,
      Math.sin(t) * 1.02,
      1.63 + Math.cos(t) * 1.02,
      -0.48,
      0.173,
      0.479,
      0.189,
    ).rotation.z = -t;
  }
  if (kind === 'peaks' || kind === 'sunrise' || kind === 'forest') {
    for (let i = -1; i <= 1; i++) {
      const h = i === 0 ? 2.12 : 1.26;
      m.part(cone, color, i * 0.928, h * 0.5, -0.239, 2.36, h, 1.12);
      if (kind !== 'forest') m.part(cone, p.white, i * 0.928, h * 0.857, -0.229, 0.758, h * 0.326, 0.379);
      else
        for (let j = 0; j < 2; j++)
          m.part(cone, p.leaf, i * 0.928, h * (0.56 + 0.16 * j), -0.239, 1.72 - j * 0.42, h * 0.641, 1.049);
    }
  } else if (kind === 'gate' || kind === 'keep' || kind === 'city') {
    if (kind === 'gate') {
      for (const s of sides) m.post(color, 0.91 * s, 0.958, 0, 0.242, 1.957);
      m.box(color, 0, 1.38, 0, 2.873, 0.118, 0.272);
      m.box(color, 0, 1.821, 0, 3.124, 0.173, 0.336);
      m.box(p.night, 0, 1.973, 0, 3.383, 0.154, 0.424);
    } else if (kind === 'keep')
      for (let i = 0; i < 3; i++) {
        m.box(p.paper, 0, 0.49 + i * 0.529, -0.217, 2.875 - 0.639 * i, 0.61, 0.89);
        m.box(color, 0, 0.761 + i * 0.529, -0.217, 3.22 - 0.671 * i, 0.216, 1.174);
        for (const s of sides) m.box(p.night, s * 0.433, 0.494 + i * 0.529, 0.252, 0.214, 0.246, 0.071);
      }
    else
      for (let i = -3; i <= 3; i++) {
        const h = 1.706 + 0.52 * Math.cos(i * 4.13);
        m.box(color, i * 0.486, h * 0.5, -0.147, 0.438, h, 0.639);
        for (let q = 0.42; q < h - 0.08; q += 0.358) m.box(p.cream, i * 0.486, q, 0.19, 0.219, 0.123, 0.064);
      }
  } else if (kind === 'bridge' || kind === 'surf' || kind === 'baths') {
    for (let i = -2; i <= 2; i++) {
      m.oval(color, i * 0.624, 0.734, 0.014, 1.152, 0.779, 0.712);
      ring(m, p.ice, i * 0.624, 0.901, 0.315, 0.721, 0.355);
      if (kind === 'baths')
        for (let j = 0; j < 3; j++)
          m.oval(p.white, i * 0.563 + Math.sin(j * 3 + i) * 0.128, 1.344 + j * 0.329, 0, 0.238, 0.58, 0.213);
    }
    if (kind === 'bridge') {
      for (const s of sides) {
        m.box(p.paper, 1.039 * s, 1.218, 0, 0.191, 1.918, 0.273);
        m.beam(p.paper, [1.039 * s, 2.067, 0], [0, 1.164, 0], 0.08);
      }
      m.box(p.red, 0, 1.141, 0, 3.701, 0.179, 0.238);
    }
  } else if (kind === 'fruit') {
    for (const s of sides) flower(m, color, 1.017 * s, 1.061, 0, 0.749);
  } else
    for (let i = -1; i <= 1; i++) {
      const y = 1.62 - Math.abs(i) * 0.474;
      if (kind === 'stars')
        for (let j = 0; j < 9; j++) {
          const t = (turn * j) / 9;
          m.oval(
            color,
            1.094 * i + 0.482 * Math.sin(t),
            y + 0.482 * Math.cos(t),
            0,
            0.12,
            0.416,
            0.159,
          ).rotation.z = -t;
        }
      else {
        m.oval(color, 1.109 * i, y, 0, 0.883, 1.281, 0.856);
        for (const s of sides) m.post(p.night, 1.109 * i, y + s * 0.588, 0, 0.515, 0.118);
        m.oval(p.gold, 1.109 * i, y, 0.379, 0.363, 0.419, 0.189);
      }
    }
}
export function crestModel(areaId: string) {
  if (!Object.hasOwn(sets, areaId)) return;
  const [kind, color, item] = sets[areaId]!;
  const m = new Model();
  m.name = areaId;
  relief(m, kind, color);
  for (const s of sides) {
    // Two rice ears curve around the miniature instead of a rectangular frame.
    for (let i = 0; i < 8; i++) {
      const t = i * 0.138;
      const x = s * (1.306 + Math.sin(t) * 0.934),
        y = 0.08 + (1 - Math.cos(t)) * 2.412;
      m.oval(i % 2 ? p.ochre : p.gold, x, y, 0.392, 0.502, 0.221, 0.269).rotation.z =
        s * (t + (i % 2 ? 0.04 : 0.82));
    }
    m.oval(p.leaf, s * 0.915, 0.142, 0.827, 1.781, 0.469, 0.639).rotation.z = 0.231 * s;
  }
  const central = itemModel({ id: areaId + '-' + item, kind: 'consumable' });
  central.position.set(0, 0.657, 0.969);
  central.scale.multiplyScalar(1.52);
  m.add(central);
  return m;
}
