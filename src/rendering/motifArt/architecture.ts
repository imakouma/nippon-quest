import type { BuildingKey } from './buildings';
import {
  type Painting,
  path,
  line,
  rect,
  oval,
  repeat,
  place,
  hills,
  sky,
  sea,
  meadow,
  shadow,
  grove,
  tree,
  sail,
} from './postcard';

function roof(color = 'roof') {
  return (
    path('M-45 2Q-26 -2 -11 -16H11Q26 -2 45 2Q38 7 0 6Q-38 7 -45 2Z', color) +
    line('M-44 2Q0 7 44 2', '#f2cc78') +
    line('M-12 -15H12', '#183549', 3)
  );
}
function hall(wall = 'snow', top = 'roof') {
  return (
    rect(-34, -27, 68, 27, wall) +
    rect(-36, -4, 72, 5, 'wood') +
    repeat(5, (i) => rect(-29 + i * 13, -21, 6, 11, 'roof', 1)) +
    rect(-6, -20, 12, 17, 'wood') +
    place(0, -26, 1, roof(top))
  );
}
const pagoda =
  repeat(5, (i) => place(64, 108 - i * 16, 1 - i * 0.13, hall('silk'))) +
  line('M64 28V9', '#664040', 3) +
  oval(64, 14, 3, 5, 'gold');
const torii =
  rect(-28, -57, 7, 57, 'silk') +
  rect(21, -57, 7, 57, 'silk') +
  rect(-35, -46, 70, 5, 'silk') +
  rect(-37, -56, 74, 6, 'silk') +
  path('M-44 -64Q0 -56 44 -64L38 -56Q0 -51 -38 -56Z', 'roof') +
  rect(-4, -55, 8, 13, 'gold');
const hillsAndTrees = (v: string, s: number) =>
  sky(s, v === 'night' ? 'night' : 'sky') +
  hills +
  meadow +
  grove(s, v === 'plum' || v === 'sakura' ? 'blossom' : 'pine');
const castle: Painting = (v, s) => {
  const wall = v === 'black' ? 'roof' : 'snow',
    top = v === 'red' ? 'silk' : 'pine';
  return (
    hillsAndTrees(v, s) +
    (v === 'river' ? sea(93) : '') +
    path('M17 107L30 78H98L111 107Z', 'stone') +
    repeat(v === 'small' ? 2 : 3, (i) => place(64, 89 - 21 * i, 1.03 - i * 0.19, hall(wall, top))) +
    (v === 'gold' ? place(64, 20, 0.6, oval(-14, 0, 5, 9, 'gold') + oval(14, 0, 5, 9, 'gold')) : '') +
    place(10, 127, 1.7, tree(v === 'sakura' || v === 'night' ? 'blossom' : 'pine')) +
    place(120, 119, 1, tree())
  );
};
const temple: Painting = (v, s) =>
  hillsAndTrees(v, s) +
  path('M21 128L53 80H74L108 128Z', 'sand') +
  shadow +
  place(64, 94, 1.25, hall(v === 'ise' ? 'sand' : 'silk', v === 'ise' ? 'wood' : 'roof')) +
  (v === 'steps' ? repeat(5, (i) => rect(42 - i * 5, 97 + i * 6, 44 + i * 10, 4, 'stone')) : '');
const shrine: Painting = (v, s) =>
  temple(v, s) +
  place(65, 113, 0.86, torii) +
  (v === 'shimenawa' ? line('M43 77Q64 96 86 77', 'gold', 6) : '');
const town: Painting = (v, s) => {
  const snow = v === 'snow';
  return (
    hillsAndTrees(v, s) +
    path('M52 73H76L114 128H12Z', v === 'canal' || v === 'willow' ? 'water' : 'sand') +
    repeat(6, (i) =>
      place(
        i % 2 ? 87 + i * 4 : 42 - i * 6,
        81 + 5 * i,
        0.36 + i * 0.074,
        hall(v === 'white' || snow ? 'snow' : 'wood', snow ? 'snow' : 'roof'),
      ),
    ) +
    (v === 'sakura' || v === 'willow' || v === 'zelkova'
      ? place(17, 118, 1.9, tree(v === 'sakura' ? 'blossom' : 'pine'))
      : '') +
    (v === 'bell' ? rect(48, 29, 17, 51, 'wood') + place(56, 30, 0.34, roof()) : '')
  );
};
const cottage =
  path('M-33 0V-27H33V0Z', 'wood') +
  path('M-45 -18L0 -75L45 -18Z', 'sand') +
  path('M-38 -18L0 -64L38 -18Z', 'wood') +
  rect(-8, -41, 16, 14, 'roof') +
  rect(-9, -21, 18, 21, 'roof');
const steam = repeat(3, (i) => line(`M${44 + i * 21} 88q-7 -10 0 -19t0 -20`, '#ffffffa6', 5));
const onsen: Painting = (v, s) =>
  town(v, s) + oval(64, 108, 65, 21, 'stone') + oval(64, 105, 58, 15, 'water') + steam;
const port: Painting = (v, s) =>
  sky(s, v === 'retro' ? 'dusk' : 'sky') +
  hills +
  repeat(8, (i) => place(i * 18, 77, 0.35, hall(i % 2 ? 'silk' : 'sand'))) +
  sea(78) +
  place(46, 106, 1.4, sail) +
  place(90, 89, 0.7, sail);
const bridge: Painting = (v, s) => {
  const count = v === 'five' ? 5 : v === 'double' ? 2 : 1;
  return (
    sky(s) +
    hills +
    sea(83) +
    repeat(
      count,
      (i) =>
        line(`M${(i * 128) / count} 80q${64 / count} -50 ${128 / count} 0`, '#805051', 10) +
        line(`M${(i * 128) / count} 76q${64 / count} -50 ${128 / count} 0`, '#fbd794', 3),
    ) +
    (v === 'water' ? line('M67 55Q64 67 64 101', '#edffff', 6) : '')
  );
};
const bridgeDeck = line('M-5 74L133 84', '#223b5a', 11) + line('M-5 69L133 79', '#fff7cf', 4);
const mast = rect(-4, -72, 8, 72, 'snow') + line('M-35 -16L0 -67L32 -11M-17 -15L0 -67L16 -13', '#fff', 2);
const buddha: Painting = (v, s) =>
  hillsAndTrees(v, s) +
  shadow +
  oval(64, 84, 35, 24, 'pine') +
  oval(64, 104, 44, 10, 'pine') +
  oval(64, 48, 24, 26, 'pine') +
  oval(64, 27, 23, 16, 'roof') +
  oval(64, 13, 8, 6, 'roof') +
  oval(64, 40, 2.5, 2.5, 'gold') +
  line('M49 49q5 4 10 0M69 49q5 4 10 0M59 61q5 2 10 0', '#193550') +
  line('M42 70q14 15 39 18', '#8cc49c', 3);
const ruins: Painting = (v, s) =>
  sky(s) +
  hills +
  path('M-2 114L16 75H48V47H84V70H105L130 114Z', 'stone') +
  place(64, 45, 0.8, tree()) +
  (v === 'clouds'
    ? repeat(7, (i) => oval(i * 24, 106 + (i % 2) * 7, 35, 14, 'snow'))
    : oval(89, 28, 14, 14, 'gold') + oval(95, 23, 14, 14, '#a8dbed'));
const rock = path('M-21 0L-24 -22L-12 -42L12 -40L23 -13L17 1Z', 'stone');
const lantern =
  oval(64, 76, 17, 24, 'silk') +
  rect(52, 51, 24, 6, 'gold') +
  rect(52, 95, 24, 6, 'roof') +
  line('M55 65Q49 77 56 88', '#ffce92', 3);
const cave: Painting = (_, s) =>
  sky(s) +
  hills +
  place(64, 123, 2.37, rock) +
  path('M30 128V91C30 47 98 47 98 91V128Z', 'roof') +
  line('M45 128L60 82M84 128L68 82', '#d4a968', 5);
const mounds: Painting = (_, s) =>
  sky(s) +
  hills +
  meadow +
  oval(64, 85, 49, 27, 'water') +
  oval(64, 81, 44, 23, 'pine') +
  path('M36 119L53 83H75L92 119Z', 'lawn');
export const architecture: Record<BuildingKey, Painting> = {
  castle,
  castleRed: (_, s) =>
    hillsAndTrees('', s) +
    place(64, 98, 1.3, hall('silk', 'silk')) +
    place(64, 58, 0.85, hall('silk', 'silk')),
  castleRuins: ruins,
  starFort: (_, s) =>
    sky(s) +
    hills +
    sea(51) +
    path('M64 31L81 52L121 55L95 80L100 115L64 98L28 115L33 80L7 55L47 52Z', 'lawn') +
    place(64, 80, 0.4, hall()),
  shrine,
  toriiSea: (_, s) =>
    sky(s, 'dusk') + hills + sea(73) + place(64, 96, 1.2, torii) + line('M28 109H42M80 110H97', '#ffb087', 4),
  toriiRow: (_, s) =>
    hillsAndTrees('', s) +
    path('M1 128L60 64H67L127 128Z', 'sand') +
    repeat(5, (i) => place(64, 72 + i * 12, 0.3 + i * 0.28, torii)),
  temple,
  pagoda: (_, s) => hillsAndTrees('', s) + pagoda,
  goldPavilion: (_, s) =>
    sky(s) +
    hills +
    sea(90) +
    place(64, 94, 1, hall('gold')) +
    place(64, 67, 0.78, hall('gold')) +
    place(64, 46, 0.55, hall('gold')) +
    line('M39 100H84M52 108H73M58 116H77', '#ffe58f', 4),
  cliffStage: (_, s) =>
    hillsAndTrees('', s) +
    repeat(5, (i) => rect(21 + 21 * i, 67, 6, 55, 'wood')) +
    line('M24 74L45 108L66 74L87 108L108 74', '#80412f', 5) +
    place(64, 74, 1.15, hall('wood')),
  mountainTemple: (v, s) => temple(v, s) + place(5, 124, 2.6, tree()) + place(118, 128, 2, tree()),
  daibutsu: buddha,
  stoneBuddha: buddha,
  onsen,
  sandBath: (_, s) =>
    sky(s) +
    hills +
    sea(68) +
    oval(64, 123, 135, 37, 'sand') +
    oval(35, 96, 10, 9, 'wood') +
    oval(69, 110, 35, 10, 'sand') +
    steam,
  archBridge: bridge,
  bigBridge: (_, s) =>
    sky(s) + hills + sea(71) + place(24, 88, 0.9, mast) + place(92, 94, 1.1, mast) + bridgeDeck,
  vineBridge: (_, s) =>
    sky(s) +
    hills +
    sea(99) +
    grove(s) +
    line('M-3 43Q64 113 132 43', '#503635', 8) +
    line('M-3 26Q64 96 132 26', '#ba7a43', 3) +
    repeat(9, (i) => line(`M${i * 16} ${31 + 31 * (1 - ((i - 4) / 4) ** 2)}v15`, '#83523b')),
  lighthouse: (_, s) =>
    sky(s) +
    sea(67) +
    place(73, 133, 1.65, rock) +
    path('M59 88L65 36H82L88 88Z', 'snow') +
    rect(61, 24, 25, 14, 'gold') +
    rect(56, 37, 35, 6, 'roof') +
    path('M55 24L73 11L91 24Z', 'silk') +
    rect(70, 54, 6, 10, 'roof'),
  port,
  fishingVillage: port,
  church: (v, s) =>
    hillsAndTrees(v, s) +
    rect(27, 62, 74, 43, 'snow') +
    path('M17 65L41 40H87L111 65Z', 'silk') +
    rect(49, 38, 30, 67, 'snow') +
    path('M46 41L64 13L82 41Z', 'roof') +
    line('M64 8V23M59 13H69', '#774e43', 3) +
    rect(57, 71, 14, 34, 'wood', 7) +
    oval(64, 55, 7, 7, 'ice'),
  oldTown: town,
  thatched: (v, s) =>
    hillsAndTrees(v, s) +
    shadow +
    place(64, 106, 1.2, cottage) +
    (v === 'snow' ? line('M13 82L64 17L115 82', '#fff', 8) : ''),
  garden: (v, s) =>
    hillsAndTrees(v, s) +
    oval(50, 96, 55, 18, 'water') +
    place(27, 91, 2, tree(v === 'plum' ? 'blossom' : 'pine')) +
    rect(89, 70, 7, 31, 'stone') +
    rect(82, 55, 21, 19, 'gold') +
    place(92, 55, 0.43, roof()),
  sunTower: (_, s) =>
    sky(s) +
    hills +
    meadow +
    path('M42 110L51 70L6 42L54 54L60 16H68L76 54L122 42L77 70L84 110Z', 'snow') +
    oval(64, 21, 12, 11, 'gold') +
    oval(64, 58, 15, 14, 'stone') +
    line('M57 57H59M69 57H71', '#182544', 3) +
    line('M46 95L54 80L61 74M82 95L74 80L67 74', '#d44a33', 5),
  tokyoTower: (_, s) =>
    sky(s, 'dusk') +
    hills +
    repeat(9, (i) => rect(i * 15, 73 + ((i * 12) % 24), 15, 55, 'roof')) +
    line('M23 116Q59 91 64 12Q68 91 105 116M41 98L78 76L55 58M85 98L50 76L73 58', '#ef5835', 6) +
    line('M64 7V35M49 66H79M34 101H94', '#fff1ce', 5) +
    rect(46, 58, 36, 9, 'silk'),
  lanternGate: (_, s) => temple('', s) + place(64, 110, 1.4, torii) + lantern,
  chinaGate: shrine,
  kofun: mounds,
  pitHouse: (_, s) => hillsAndTrees('', s) + place(32, 86, 0.66, cottage) + place(78, 113, 0.92, cottage),
  stoneTomb: (_, s) =>
    hillsAndTrees('', s) +
    shadow +
    place(37, 107, 1, rock) +
    place(89, 107, 1, rock) +
    oval(64, 60, 53, 14, 'stone'),
  mine: (v, s) =>
    cave(v, s) +
    repeat(5, (i) =>
      place(25 + i * 9, 112 + (i % 2) * 8, 0.3, rock).replace(
        'url(#stone)',
        v === 'gold' ? 'url(#gold)' : v === 'copper' ? 'url(#silk)' : 'url(#snow)',
      ),
    ),
  brickFactory: (_, s) =>
    hillsAndTrees('', s) + rect(84, 21, 12, 74, 'silk') + place(63, 104, 1.35, hall('silk')),
  warehouse: town,
  school: temple,
  ornateGate: (_, s) => temple('', s) + place(64, 110, 1.2, torii) + place(64, 39, 1.3, roof('gold')),
  undergroundHall: () =>
    rect(0, 0, 128, 128, 'roof') + repeat(6, (i) => rect(8 + 21 * i, 0, 12, 104, 'stone')) + sea(102, 'roof'),
  quarry: cave,
  sandArt: (_, s) =>
    sky(s) +
    sea(50) +
    oval(64, 109, 85, 44, 'sand') +
    oval(64, 95, 42, 21, 'gold') +
    rect(55, 87, 18, 13, 'wood'),
  kilnVillage: town,
  stonePath: (_, s) =>
    hillsAndTrees('', s) +
    repeat(7, (i) => rect(58 - i * 6, 64 + i * 10, 12 + i * 12, 9, 'stone')) +
    place(20, 109, 3, tree()) +
    place(108, 109, 3, tree()),
};
