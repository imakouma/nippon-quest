import { portraitOrder } from './portraitOrder';

// Keep prefectures on their game's island. Niigata and Shizuoka are in the eastern cast.
export const westRegions = {
  hokuriku: ['toyama', 'ishikawa', 'fukui'],
  tokai: ['gifu', 'aichi', 'mie'],
  kinki: ['shiga', 'kyoto', 'osaka', 'hyogo', 'nara', 'wakayama'],
  chugoku: ['tottori', 'shimane', 'okayama', 'hiroshima', 'yamaguchi'],
  shikoku: ['tokushima', 'kagawa', 'ehime', 'kochi'],
  'kyushu-okinawa': ['fukuoka', 'saga', 'nagasaki', 'kumamoto', 'oita', 'miyazaki', 'kagoshima', 'okinawa'],
} as const;
export const westPages = [
  ...Object.entries(westRegions).flatMap(([region, areas]) =>
    areas.map((area) => ({
      area,
      region,
      columns: 4,
      rows: 3,
      ids: portraitOrder[area],
    })),
  ),
  {
    area: 'guardians',
    region: 'guardians',
    columns: 3,
    rows: 2,
    ids: [
      'hokuriku-islandboss-kagamiutsushi',
      'tokai-islandboss-nagaretae',
      'kinki-islandboss-rokkagi-no-ori',
      'chugoku-islandboss-itsutsu-no-kataribe',
      'shikoku-islandboss-yotsu-no-tenbin',
      'kyushu-okinawa-islandboss-chishikigui',
    ],
  },
];
const ids = new Set(westPages.flatMap((page) => page.ids));
export function hasWestJapanModel(id: string) {
  return ids.has(id);
}

// west/forms.webp のセル順。各県の主の第1変身を収録。
export const westForms = [
  'toyama-boss-tateyama-ou',
  'ishikawa-boss-yukitsuri-oomatsu',
  'fukui-boss-echizen-gani-ou',
  'gifu-boss-gassho-daiou',
  'aichi-boss-kinshachi-ou',
  'mie-boss-iseebi-taisho',
  'shiga-boss-dainamazu',
  'kyoto-boss-amano-hiryu',
  'osaka-boss-takoishi-daio',
  'hyogo-boss-shirasagi-tenshu',
  'nara-boss-shika-daio',
  'wakayama-boss-kuroshio-ryu',
  'tottori-boss-sakyu-majin',
  'shimane-boss-kagura-orochi',
  'okayama-boss-kibi-no-onio',
  'hiroshima-boss-momiji-ryu',
  'yamaguchi-boss-akiyoshi-daiou',
  'tokushima-boss-awaodori-ou',
  'kagawa-boss-oudon-ryu',
  'ehime-boss-ishizuchi-ou',
  'kochi-boss-kuroshio-kujira',
  'fukuoka-boss-hiraodaio',
  'saga-boss-akajishi-oh',
  'nagasaki-boss-unzen-ryu',
  'kumamoto-boss-mushagaeshi',
  'oita-boss-yukemuryu',
  'miyazaki-boss-takachiho-no-nushi',
  'kagoshima-boss-sakurajimaguma',
  'okinawa-boss-dairyuchu',
];
