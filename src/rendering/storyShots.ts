import { journeyShot, type Journey } from './storyJourney';

/** Stage direction follows the scene numbers in PAPER_THEATER_V92. Scene 5 reuses
 * the partner picker; its following shot introduces the three actual pairings. */
const sets = {
  market: [16],
  orchard: [17, 9],
  meadow: [19, 1, 2, 20],
  woods: [3, 21, 29, 30, 35, 36, 37, 38],
  river: [4, 10, 11, 22],
  plaza: [5, 6, 7, 8, 23, 24, 25, 26, 181, 182, 83, 84, 85, 90, 183],
  workshop: [12, 27, 28],
  pass: [13, 14, 15],
  castle: [31, 32, 33, 34],
  lake: [39, 40, 41, 42, 43, 44, 45, 46, 47],
  stream: [48, 49, 50, 51, 52, 53, 54, 55, 56],
  harbor: [18, 57, 58, 59, 60, 61, 62, 63, 64, 65],
  crater: [66, 67, 68, 69, 70, 71, 72, 73, 74],
  sea: [75, 76, 77, 78, 79, 80, 81, 82, 88],
  festival: [86, 87, 89, 184],
} as const;

const props = {
  apples: [9, 12],
  stream: [10, 47, 51],
  bridge: [11, 69],
  boards: [27],
  lantern: [2, 13, 14, 20, 28, 86, 89],
  sign: [15, 21, 29, 38, 56, 65, 73, 74, 83, 184],
  book: [42, 53, 55, 57, 90, 182],
  branch: [3, 31, 32],
  orb: [7, 25],
  gate: [33, 34, 35, 36, 37],
  ripple: [4, 22, 43, 45, 52, 54, 78, 79, 80, 81, 82, 88],
  boat: [39, 44, 46, 75],
  map: [40, 67, 77],
  fish: [41, 76],
  waterfall: [30, 49],
  moss: [48, 50],
  shells: [59, 60],
  soup: [58, 61, 62, 63, 64],
  spinner: [66, 68, 70, 71, 72],
  drum: [84, 87, 181, 183],
  cards: [85],
} as const;
function keyFor<K extends string>(table: Record<K, readonly number[]>, id: number) {
  return (Object.keys(table) as K[]).find((key) => table[key].includes(id));
}
const guests = {
  'aomori-ringoron': [1, 17],
  'aomori-oka-musha': [31, 33, 34, 38],
  'aomori-buna-taiju': [35, 36, 37],
  'aomori-hachiro-ryu': [43, 44, 45, 46],
  'aomori-oirase-kokejin': [52, 53, 54, 55, 56],
  'aomori-nabe-shogun': [61, 62, 63, 64, 65],
  'aomori-kaza-mimizuku': [70, 71, 72, 73, 74],
  'aomori-kuro-magurodo': [79, 80, 81, 82],
  'aomori-himemassu': [41],
  'aomori-umi-nyan': [59],
  'aomori-nebuta-taisho': [87],
  'aomori-boss-tsugaru-no-nushi': [88],
} as const;
const temporary = { 'iwate-kagurabi': [2, 20], 'iwate-kodamaru': [3, 21], 'iwate-izumiko': [4, 22] };
const visitors = {
  'npc-aomori-smith': [12, 27, 28, 84, 181, 183],
  'npc-aomori-shop': [9, 58],
  'npc-aomori-dex': [31, 32, 42, 67],
  'story-shiori': [83, 85, 89, 90, 182],
  'story-kanae': [2, 3, 4, 7, 15, 20, 21, 25, 26],
  npc_talk_2: [29, 30, 48, 49, 50, 51, 60, 66, 68, 69],
  'story-child': [17, 57, 184],
  'story-riku': [5, 6, 8, 23, 24],
  'npc-aomori-board': [86],
  ferry: [18, 39, 40, 47, 75, 76, 77, 78],
} as const;
const rivals: Record<string, string> = {
  'iwate-kagurabi': 'iwate-izumiko',
  'iwate-izumiko': 'iwate-kodamaru',
  'iwate-kodamaru': 'iwate-kagurabi',
};
function aomoriStoryShot(key: string, beat: number) {
  const [, scene, selected, recruit] = key.split('/');
  const id = Number(scene);
  const location = keyFor(sets, id);
  if (!location) throw new Error('Unknown story shot: ' + key);
  const hero = ![16, 17, 18].includes(id);
  const partner = selected ?? keyFor(temporary, id);
  const rival = selected && rivals[selected];
  const guest = rival && [5, 6, 8, 24].includes(id) ? rival : keyFor(guests, id);
  const third = id === 5 && rival ? rivals[rival] : undefined;
  const resident =
    id === 16
      ? beat === 3
        ? 'npc-aomori-smith'
        : beat === 4
          ? 'npc_talk_2'
          : 'story-grower'
      : (keyFor(visitors, id) ?? (guest || id === 19 || id === 22 ? undefined : 'npc_talk_3'));
  const prop =
    id === 16
      ? beat === 3
        ? 'tools'
        : beat === 1 || beat === 4
          ? 'sign'
          : 'apples'
      : id === 18
        ? beat === 8
          ? 'book'
          : 'barrier'
        : keyFor(props, id);
  const night = location === 'festival' || location === 'pass' || [20, 88].includes(id);
  return { id, location, hero, partner, recruit, guest, third, resident, prop, night };
}
export type StoryShot = ReturnType<typeof aomoriStoryShot> & { journey?: Journey };
export function storyShot(key: string, beat = 0): StoryShot {
  return key.startsWith('journey/') ? journeyShot(key) : aomoriStoryShot(key, beat);
}
