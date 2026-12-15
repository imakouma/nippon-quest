import { MONSTER_DESIGNS } from '../monsters';

// Keep prefectures on their game's island. Niigata and Shizuoka are in the eastern cast.
export const westRegions = {
  hokuriku: ['toyama', 'ishikawa', 'fukui'],
  tokai: ['gifu', 'aichi', 'mie'],
  kinki: ['shiga', 'kyoto', 'osaka', 'hyogo', 'nara', 'wakayama'],
  chugoku: ['tottori', 'shimane', 'okayama', 'hiroshima', 'yamaguchi'],
  shikoku: ['tokushima', 'kagawa', 'ehime', 'kochi'],
  'kyushu-okinawa': ['fukuoka', 'saga', 'nagasaki', 'kumamoto', 'oita', 'miyazaki', 'kagoshima', 'okinawa'],
};
const designs = Object.keys(MONSTER_DESIGNS).filter((id) => !id.includes('.'));
export const westPages = [
  ...Object.entries(westRegions).flatMap(([region, areas]) =>
    areas.map((area) => ({
      area,
      region,
      columns: 4,
      rows: 3,
      ids: designs.filter((id) => id.startsWith(area + '-')),
    })),
  ),
  {
    area: 'guardians',
    region: 'guardians',
    columns: 3,
    rows: 2,
    ids: Object.keys(westRegions).flatMap((region) =>
      designs.filter((id) => id.startsWith(region + '-islandboss-')),
    ),
  },
];
const ids = new Set(westPages.flatMap((page) => page.ids));
export function hasWestJapanModel(id: string) {
  return ids.has(id);
}

export const westForms = [...ids].filter((id) => Object.hasOwn(MONSTER_DESIGNS, id + '.p0'));
