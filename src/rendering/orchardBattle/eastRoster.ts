import { MONSTER_DESIGNS } from '../monsters';

export const starters = ['iwate-kagurabi', 'iwate-kodamaru', 'iwate-izumiko'];

const regions = {
  tohoku: ['iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'],
  hokkaido: ['hokkaido'],
  kanto: ['ibaraki', 'tochigi', 'gunma', 'saitama', 'chiba', 'tokyo', 'kanagawa'],
  hokuriku: ['niigata'],
  koshinetsu: ['yamanashi', 'nagano'],
  tokai: ['shizuoka'],
};
const guardians = [
  'tohoku-boss-rokufuyu',
  'hokkaido-islandboss-shirogane-oowashi',
  'kanto-islandboss-nanatsu-kage',
  'koshinetsu-islandboss-senrin-utsuro',
  'koshinetsu-boss',
];
const designs = Object.keys(MONSTER_DESIGNS);
const opponents = designs.filter((id) => !id.includes('.') && !guardians.includes(id));
export const eastPages = [
  ...Object.entries(regions).flatMap(([region, areas]) =>
    areas.map((area) => {
      const ids = opponents.filter((id) => id.startsWith(area + '-'));
      if (area === 'iwate') ids.push(...starters);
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
export const eastForms = designs.filter((id) => /\.p\d+$/.test(id) && ids.has(id.split('.')[0]!));
export const eastPortraitForms = [...eastForms, 'aomori-boss-tsugaru-no-nushi.p0'];
