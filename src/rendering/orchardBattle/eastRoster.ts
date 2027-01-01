import { portraitOrder } from './portraitOrder';

export const starters = ['iwate-kagurabi', 'iwate-kodamaru', 'iwate-izumiko'];

const regions = {
  tohoku: ['iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'],
  hokkaido: ['hokkaido'],
  kanto: ['ibaraki', 'tochigi', 'gunma', 'saitama', 'chiba', 'tokyo', 'kanagawa'],
  hokuriku: ['niigata'],
  koshinetsu: ['yamanashi', 'nagano'],
  tokai: ['shizuoka'],
} as const;
const guardians = [
  'tohoku-boss-rokufuyu',
  'hokkaido-islandboss-shirogane-oowashi',
  'kanto-islandboss-nanatsu-kage',
  'koshinetsu-islandboss-senrin-utsuro',
  'koshinetsu-boss',
];
export const eastPages = [
  ...Object.entries(regions).flatMap(([region, areas]) =>
    areas.map((area) => {
      const ids = area === 'iwate' ? [...portraitOrder.iwate, ...starters] : portraitOrder[area];
      const columns = 4;
      return { area, region, ids, columns, rows: Math.ceil(ids.length / columns) };
    }),
  ),
  { area: 'east-guardians', region: 'guardians', ids: guardians, columns: 3, rows: 2 },
];
const ids = new Set(eastPages.flatMap((page) => page.ids));
export function hasEastJapanModel(id: string) {
  return ids.has(id);
}
// east/forms.webp のセル順。追加の形態は本編と同じ3Dモデルで表示。
export const eastForms = [
  'iwate-boss-konjiki-no-tora.p0',
  'iwate-midboss-tetsubin-game.p0',
  'miyagi-boss-mikazuki-shogun.p0',
  'akita-boss-namahage-ou.p0',
  'yamagata-boss-juhyo-no-kami.p0',
  'fukushima-midboss-goshiki-slime.p0',
  'fukushima-boss-tsurugajo-no-nushi.p0',
  'tohoku-boss-rokufuyu.p0',
  'tohoku-boss-rokufuyu.p1',
  'hokkaido-boss-higuma-daio.p0',
  'ibaraki-boss-tsukuba-gama-o.p0',
  'tochigi-boss-kegon-ryuo.p0',
  'gunma-boss-gankake-daruma.p0',
  'saitama-boss-yomatsuri-daio.p0',
  'chiba-boss-shoyu-ryu.p0',
  'tokyo-boss-mihara-no-nushi.p0',
  'kanagawa-boss-yokohama-shishi-oh.p0',
  'niigata-boss-shinanogawa-no-nushi.p0',
  'yamanashi-boss-suisho-ryu.p0',
  'nagano-boss-inazuma-raicho.p0',
  'koshinetsu-boss.p0',
  'shizuoka-boss-fujimine-ou.p0',
];
export const eastPortraitForms = [...eastForms, 'aomori-boss-tsugaru-no-nushi.p0'];
