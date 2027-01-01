import type { NatureKey } from './nature';
import {
  type Painting,
  path,
  line,
  oval,
  rect,
  repeat,
  place,
  sky,
  hills,
  sea,
  sail,
  peaks,
  meadow,
  grove,
  tree,
} from './postcard';

const mountain: Painting = (v, s) =>
  sky(s) +
  (v === 'twin' || v === 'range' ? place(-6, 8, 0.78, peaks) + place(36, 9, 0.8, peaks) : peaks) +
  (v === 'sea' || v === 'lake' ? sea(78) : meadow + grove(s)) +
  (v === 'ropeway'
    ? line('M2 63L120 26', '#263b56', 2) + rect(77, 37, 18, 14, 'silk') + rect(79, 39, 14, 5, 'ice')
    : '');
const island = (x: number, y: number, size: number) =>
  place(
    x,
    y,
    size,
    oval(0, 0, 24, 4, 'snow') +
      path('M-22 0Q-10 -9 -7 -18Q-3 -29 10 -13L22 0Z', 'stone') +
      oval(-4, -18, 10, 4, 'pine') +
      oval(6, -13, 9, 5, 'pine'),
  );
const lake: Painting = (v, s) =>
  sky(s) +
  (v === 'mountain' || v === 'fuji' || v === 'alps' ? peaks : hills) +
  grove(s, v === 'autumn' ? 'silk' : 'pine') +
  sea(76, v === 'deep' ? 'sky' : 'water') +
  (v === 'island' || v === 'five'
    ? island(61, 92, 0.88)
    : v === 'statue'
      ? oval(34, 108, 14, 5, 'stone') + oval(34, 87, 6, 21, 'gold') + oval(34, 64, 6, 6, 'gold')
      : v === 'sail'
        ? place(53, 98, 1.2, sail)
        : '') +
  place(5, 117, 1.72, tree(v === 'autumn' ? 'gold' : 'pine')) +
  place(119, 123, 1.27, tree(v === 'autumn' ? 'silk' : 'pine'));
const channel =
  path('M52 71C85 82 8 93 28 128H118C59 94 119 75 62 71Z', 'water') +
  line('M65 76C99 87 47 96 52 117M89 115L97 121', '#bffbef', 2);
const river: Painting = (v, s) =>
  sky(s) +
  (v === 'alps' ? peaks : hills) +
  meadow +
  grove(s) +
  channel +
  (v === 'bridge' ? line('M20 98L110 91', '#96574d', 7) : '');
const boat =
  path('M-26 -4Q0 0 27 -6L14 6H-16Z', 'wood') +
  line('M-10 -7L-2 -19', '#563d4a', 7) +
  oval(-1, -23, 5, 5, 'sand') +
  path('M-10 -25L0 -32L10 -25Z', 'gold') +
  line('M-15 -18L18 12', '#efba73', 2.5);
const cliff =
  path('M-2 37L17 24L39 44L31 65L47 95L-2 128Z', 'stone') +
  path('M-2 82L12 36L22 54L16 78L25 66L39 96L0 113Z', '#285964') +
  path('M-3 17Q15 -1 28 24T43 46Q19 35 -3 41Z', 'pine');
const cascade =
  path('M47 36Q54 63 35 99Q58 111 90 99Q72 64 76 36Z', 'ice') +
  line('M50 37Q57 65 48 97M69 37Q66 72 80 98M63 44V85', '#f9ffff', 3) +
  repeat(7, (i) => oval(39 + i * 8, 99 + (i % 2) * 3, 12, 5, 'snow')) +
  line('M30 109Q56 116 99 110', '#c1fff4', 3);
const gorge: Painting = (v, s) =>
  sky(s) +
  hills +
  sea(74) +
  cliff +
  `<g transform="translate(128) scale(-1 1)">${cliff}</g>` +
  repeat(4, (i) =>
    place(
      i % 2 === 0 ? 8 : 118,
      50 + i * 16,
      1 + i * 0.14,
      tree(v === 'autumn' ? (i % 2 ? 'gold' : 'silk') : 'pine'),
    ),
  ) +
  (v === 'waterfall'
    ? place(30, 33, 0.65, cascade)
    : v === 'boat'
      ? place(58, 105, 0.9, boat)
      : v === 'train' || v === 'arch'
        ? line('M19 71Q64 14 109 71', '#9d473f', 6) +
          line('M12 46H116', '#d75f3a', 5) +
          (v === 'train' ? rect(47, 34, 28, 10, 'gold') : '')
        : '');
const waterfall: Painting = (v, s) =>
  sky(s) +
  hills +
  rect(0, 32, 128, 70, 'stone') +
  grove(s, v === 'autumn' ? 'silk' : 'pine') +
  sea(95) +
  cliff +
  (v === 'wide' ? place(-20, 0, 1, cascade) + place(31, 0, 1, cascade) : cascade) +
  place(121, 124, 1.53, tree(v === 'autumn' ? 'silk' : 'pine')) +
  (v === 'pagoda'
    ? rect(18, 62, 11, 51, 'silk') + repeat(3, (i) => path(`M9 ${76 + i * 12}l15 -13 15 13Z`, 'roof'))
    : '');
const wash =
  path('M0 105Q22 83 60 100T132 91V131H0Z', 'sand') + line('M0 105Q22 83 60 100T132 91', '#fff9ea', 4);
const beach: Painting = (v, s) =>
  sky(s) +
  sea(53, v === 'emerald' ? 'water' : 'ice') +
  place(89, 71, 0.8, sail) +
  wash +
  (v === 'car'
    ? rect(34, 101, 40, 13, 'silk') +
      rect(39, 95, 23, 8, 'roof') +
      oval(42, 115, 6, 6, 'roof') +
      oval(64, 115, 6, 6, 'roof')
    : '');
const islands: Painting = (_, s) =>
  sky(s) + sea(50) + repeat(7, (i) => island(8 + ((i * 49) % 110), 59 + i * 7, 0.55 + i * 0.089));
const shore: Painting = (v, s) =>
  sky(s, v === 'candle' ? 'dusk' : 'sky') +
  sea(58) +
  path('M-5 22L38 24L67 45L47 80L-5 110Z', 'stone') +
  path('M0 15Q36 6 70 41L37 33L11 54L0 43Z', 'pine') +
  island(100, 73, 0.77) +
  line('M4 109Q32 90 55 91M55 83Q65 78 69 64', '#f5fff8', 4) +
  (v === 'candle' ? path('M83 110L91 59H98L106 110Z', 'stone') + oval(94, 49, 8, 9, 'gold') : '');
const forest: Painting = (v, s) =>
  sky(s) +
  hills +
  meadow +
  grove(s) +
  repeat(7, (i) =>
    place(
      i * 22,
      98 + ((i * 37) % 22),
      1.5 + (i % 3) * 0.34,
      tree(v === 'mist' ? 'ice' : i % 3 ? 'pine' : 'lawn'),
    ),
  );
const blossom = (c: string) =>
  repeat(6, (i) => place(0, 0, 1, oval(0, -4, 2.6, 4.4, c), i * 60)) + oval(0, 0, 2.7, 2.7, 'gold');
const flowerColors: Record<string, string> = {
  purple: '#a988f6',
  white: 'snow',
  tulip: 'silk',
  red: 'silk',
  blue: 'ice',
  yellow: 'gold',
};
const flowers: Painting = (v, s) =>
  sky(s) +
  hills +
  meadow +
  repeat(31, (i) =>
    place((i * 55 + s) % 128, 72 + i * 1.8, 0.4 + i * 0.039, blossom(flowerColors[v] ?? 'blossom'), i * 47),
  );
const alpine: Painting = (_, s) =>
  sky(s) + peaks + meadow + repeat(7, (i) => place(i * 20, 99 + (i % 2) * 12, 0.6, tree()));
const eruption: Painting = (v, s) =>
  sky(s) +
  peaks +
  (v === 'sea' ? sea(76) : meadow) +
  repeat(7, (i) => oval(64 + i * 6, 16 - i * 1.7, 4 + i, 4 + i, 'snow'));
const pools = path('M0 84C39 62 82 96 105 72Q128 57 132 86V128H0Z', 'water');
const reeds = repeat(6, (i) =>
  place(
    7 + i * 23,
    126,
    0.7 + (i % 2) * 0.4,
    line('M0 0Q-2 -16 -11 -18M0 0Q0 -17 8 -23M0 0V-32', '#71a23d', 3) + oval(0, -34, 3, 8, 'sand'),
  ),
);
export const landscapes: Record<NatureKey, Painting> = {
  mountain,
  snowPeak: mountain,
  volcano: eruption,
  volcanicVent: (_, s) =>
    alpine('', s) +
    path('M0 113L16 66L53 80L88 53L130 102V130H0Z', 'stone') +
    repeat(8, (i) => oval(40 + i * 3, 81 - i * 8, 6 + i, 10, '#f8fffbcc')),
  highland: alpine,
  mesa: (_, s) => sky(s) + path('M0 94L31 36H94L128 91Z', 'stone') + rect(27, 32, 73, 13, 'pine') + meadow,
  lake,
  pond: lake,
  spring: (v, s) =>
    lake(v, s) +
    (v === 'carp'
      ? place(
          53,
          101,
          1.4,
          oval(0, 0, 17, 6, 'silk') + path('M13 0L23 -8V8Z', 'silk') + oval(-10, -2, 1, 1, '#222'),
          -18,
        )
      : ''),
  waterfall,
  gorge,
  river,
  riverBoat: (v, s) => lake(v, s) + place(60, 105, 1.4, boat),
  tubBoat: (v, s) => lake(v, s) + place(60, 105, 1.5, boat) + oval(60, 108, 27, 12, 'wood'),
  beach,
  mirrorBeach: (_, s) =>
    sky(s, 'dusk') + sea(64, 'dusk') + line('M42 82H70M30 92H89M52 103H73', '#ffe6a9', 5),
  sandbar: (v, s) =>
    sky(s) +
    (v === 'fuji' ? peaks : hills) +
    sea(74) +
    path('M0 128L89 80L41 128Z', 'sand') +
    repeat(8, (i) => place(11 + i * 10, 122 - 5 * i, 1 - i * 0.1, tree())),
  island: (_, s) => sky(s) + sea(68) + island(68, 94, 2),
  islands,
  rockyCoast: shore,
  capeCliff: shore,
  strait: (_, s) => sky(s) + hills + sea(68) + place(51, 96, 1.3, sail),
  whirlpool: (_, s) =>
    sky(s) +
    sea(42) +
    repeat(6, (i) =>
      place(
        64,
        84,
        1 - i * 0.14,
        line('M-51 0C-52 -39 53 -32 52 0C50 24 -30 33 -40 9', '#e3fffb', 4),
        i * 27,
      ),
    ),
  driftIce: (_, s) =>
    sky(s) +
    sea(56) +
    repeat(9, (i) =>
      place(
        (i * 43) % 132,
        60 + i * 8,
        0.47 + i * 0.11,
        path('M-19 -4L8 -6L20 1L-1 6L-22 3Z', 'snow') + path('M-22 3L-1 6L20 1L14 8L-4 11L-20 8Z', 'ice'),
      ),
    ),
  cave: () =>
    rect(0, 0, 128, 128, 'roof') +
    sea(86) +
    repeat(7, (i) => path(`M${i * 19 - 3} 0l11 ${34 + ((i * 33) % 40)} 12 -85Z`, 'stone')) +
    repeat(5, (i) => path(`M${i * 30 - 8} 129l13 ${-20 - i * 3} 14 45Z`, 'stone')),
  karst: (_, s) =>
    alpine('', s) +
    repeat(16, (i) =>
      place((i * 51) % 128, 87 + i * 3, 0.6 + i * 0.06, path('M-7 0L-4 -8L1 -10L7 0Z', 'snow')),
    ),
  flowers,
  sakura: (v, s) =>
    (v === 'river' ? river(v, s) : sky(s) + hills + meadow) +
    grove(s, 'blossom') +
    place(40, 114, 2.7, tree('blossom')) +
    repeat(9, (i) => place(13 + i * 14, 117 - ((i * 41) % 100), 0.5, blossom('blossom'))),
  riceTerrace: (_, s) =>
    sky(s) +
    hills +
    repeat(6, (i) =>
      path(`M0 ${65 + i * 12}Q48 ${52 + i * 12} 128 ${65 + i * 11}V128H0Z`, i % 2 ? 'lawn' : 'water'),
    ),
  forest,
  bigCedar: (_, s) =>
    forest('', s) +
    path('M30 128Q56 100 48 0H76Q68 82 99 128Z', 'wood') +
    line('M46 124Q64 103 59 19M83 128Q65 100 68 64', '#845344', 4) +
    place(36, 59, 2.1, tree()) +
    place(96, 54, 2.1, tree()),
  wetland: (v, s) =>
    sky(s) +
    hills +
    meadow +
    pools +
    reeds +
    (v === 'boardwalk' ? path('M36 128L75 79H79L74 128Z', 'wood') : ''),
  dunes: (_, s) =>
    sky(s) +
    sea(60) +
    path('M0 75Q63 91 128 52V128H0Z', 'sand') +
    path('M0 70Q46 65 128 108V128H0Z', 'sand') +
    path('M0 128Q77 93 128 99V128Z', 'sand'),
  icyTrees: (_, s) =>
    sky(s) +
    peaks +
    rect(0, 82, 128, 46, 'snow') +
    repeat(6, (i) => place(i * 22, 90 + (i % 2) * 24, i % 2 ? 1.5 : 1, tree('snow'))),
  jade: (_, s) =>
    shore('', s) + path('M37 77L54 64H81L99 78L70 114Z', 'pine') + path('M37 77L72 83L81 64L54 64Z', 'ice'),
  sacredRock: (_, s) => forest('', s) + path('M0 128L13 21L69 53L45 128ZM68 128L96 31L128 25V128Z', 'stone'),
};
