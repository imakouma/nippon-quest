import type { EventKey } from './events';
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
  meadow,
  shadow,
  tree,
  grove,
} from './postcard';

function lantern(color: string) {
  return (
    oval(0, 0, 8, 11, color) +
    rect(-5, -12, 10, 4, 'roof') +
    rect(-5, 8, 10, 4, 'roof') +
    oval(-3, -2, 2, 5, '#fff5bc88')
  );
}
const lanterns = (s: number) =>
  line('M-5 8Q64 39 134 8', '#162642', 2) +
  repeat(7, (i) =>
    place(6 + i * 19, 17 + 11 * (1 - ((i - 3) / 3) ** 2), 0.86, lantern((i + s) % 2 ? 'silk' : 'gold')),
  );
const fan = path('M0 0L-27 -18Q0 -52 27 -18Z', 'silk') + line('M-17 -25L0 0V-28M0 0L17 -25', '#ffdb78', 2);
function burst(x: number, y: number, r: number, color: string) {
  return place(
    x,
    y,
    r,
    oval(0, 0, 25, 25, '#fff4ac20') +
      repeat(16, (i) =>
        place(
          0,
          0,
          i % 2 ? 0.78 : 1,
          line('M0 -8Q0 -25 5 -28', color, 2.1) + oval(6, -33, 1.8, 1.8, '#fff7c5'),
          i * 22.5,
        ),
      ) +
      oval(0, 0, 6, 6, 'gold'),
  );
}
const night = (s: number) => sky(s, 'night') + path('M0 99Q35 69 70 92Q98 62 128 88V128H0Z', 'roof');
const mask = (color: string) =>
  oval(0, 0, 39, 41, 'roof') +
  path('M-30 -18Q-15 -37 0 -21Q15 -37 30 -18Q44 15 9 36H-9Q-44 15 -30 -18Z', color) +
  path('M-25 -8Q-14 -8 -4 1Q-22 13 -25 -8ZM25 -8Q14 -8 4 1Q22 13 25 -8Z', '#fff9df') +
  oval(-13, 0, 4, 5, 'roof') +
  oval(13, 0, 4, 5, 'roof') +
  line('M-27 -15Q-19 -17 -5 -6M27 -15Q19 -17 5 -6M-16 23Q-8 15 0 20Q10 15 16 23', '#2b1b32', 4) +
  line('M-27 6L-18 10L-24 14M27 6L18 10L24 14', '#ee6536', 3) +
  path('M0 -5L-5 12H5Z', 'gold');
const float =
  rect(13, 92, 102, 17, 'silk') +
  rect(7, 88, 114, 7, 'gold') +
  rect(9, 106, 110, 7, 'gold') +
  repeat(5, (i) => oval(24 + i * 20, 101, 4, 4, 'gold')) +
  rect(20, 114, 88, 12, 'roof');
const nebuta: Painting = (_, s) =>
  night(s) +
  burst(19, 35, 0.72, '#ffbd6c') +
  burst(107, 29, 0.94, '#62f4ff') +
  path('M8 91Q2 68 10 49L25 65L19 22L46 39L60 7L81 45L104 18L99 57L124 40L107 92Z', 'silk') +
  place(64, 55, 1.05, mask('sand'), -8) +
  place(14, 94, 0.83, fan, -32) +
  place(116, 94, 0.83, fan, 32) +
  float;
const parade: Painting = (_, s) =>
  night(s) +
  lanterns(s) +
  place(62, 82, 1.35, fan) +
  place(28, 74, 1.44, lantern('gold')) +
  place(98, 74, 1.44, lantern('silk')) +
  float;
const eye = (x: number, y: number) => oval(x, y, 3.2, 4.9, '#263454') + oval(x - 1, y - 2, 1.2, 1.4, '#fff');
function face(color: string, features: string) {
  return (
    oval(64, 65, 36, 33, color) +
    features +
    oval(64, 78, 24, 15, 'snow') +
    eye(48, 64) +
    eye(80, 64) +
    oval(64, 73, 7, 5, 'roof') +
    line('M64 77V80Q60 85 57 81M64 80Q68 85 71 81', '#573532', 2.2)
  );
}
const field = (s: number) => sky(s) + hills + meadow + grove(s) + shadow;
const costume = (color: string) =>
  path('M25 125Q29 79 64 77Q98 79 103 125Z', color) +
  line('M45 88L72 121M83 88L64 111', '#fef4d1', 7) +
  rect(29, 113, 70, 10, 'gold');
const dancer: Painting = (v, s) =>
  night(s) +
  lanterns(s) +
  costume(v === 'awa' ? 'silk' : 'pine') +
  oval(64, 65, 28, 31, 'roof') +
  oval(64, 67, 22, 24, 'sand') +
  eye(54, 64) +
  eye(74, 64) +
  line('M58 76Q64 83 70 76', '#ae4345', 3) +
  (v === 'awa' ? path('M25 51Q59 -15 101 51Z', 'gold') : oval(84, 44, 9, 9, 'silk')) +
  place(36, 109, 1.4, fan, -34);
function bird(body: string, head: string) {
  return (
    line('M61 76L50 106M75 76L79 107', '#303857', 3) +
    oval(67, 73, 32, 16, body) +
    path('M49 70Q53 36 108 70L66 81Z', 'roof') +
    line('M51 70Q32 62 43 41', body, 10) +
    path('M44 38L8 43L40 46Z', 'gold') +
    oval(44, 38, 11, 9, body) +
    oval(45, 32, 7, 3, head) +
    oval(39, 37, 2, 2, 'roof')
  );
}
const horse: Painting = (_, s) =>
  field(s) +
  line('M40 77V107M53 77V102M76 77V103M86 77V108M92 70Q110 74 106 93', '#533348', 6) +
  oval(64, 72, 35, 19, 'wood') +
  line('M44 68L32 35', '#9b5b39', 18) +
  oval(27, 45, 16, 19, 'wood') +
  oval(21, 55, 12, 8, 'sand') +
  eye(24, 42) +
  path('M21 31L18 15L31 28L35 15L48 51L37 45Z', 'roof');
const water = (s: number) => sky(s) + sea(50);
const fish =
  oval(65, 78, 36, 21, 'ice') +
  path('M92 76Q108 59 116 63Q110 76 116 94Q99 92 92 76Z', 'ice') +
  oval(47, 58, 10, 10, 'ice') +
  eye(47, 58) +
  line('M31 77Q41 82 49 77', '#294977');
const pinwheel =
  repeat(4, (i) => place(0, 0, 1, path('M0 0L-14 -21H6L12 -13Z', i % 2 ? 'gold' : 'silk'), 90 * i)) +
  oval(0, 0, 4, 4, 'snow');
export const festivals: Record<EventKey, Painting> = {
  nebutaFloat: nebuta,
  namahageMask: (_, s) =>
    night(s) + place(64, 66, 1.34, mask('silk')) + path('M28 40L22 10L48 31ZM100 40L106 10L80 31Z', 'gold'),
  fireworks: (_, s) =>
    night(s) +
    sea(94, 'roof') +
    burst(38, 32, 0.84, '#ffce59') +
    burst(92, 52, 1.14, '#ff8db7') +
    burst(29, 73, 0.48, '#83fdf9'),
  kanto: (_, s) =>
    night(s) +
    line('M64 7V127', '#cd8c40', 4) +
    repeat(
      5,
      (i) =>
        line(`M${46 - i * 7.5} ${10 + i * 18}h${36 + i * 15}`, '#edba6c') +
        repeat(i + 2, (j) => place(56 - i * 7.5 + j * 15, 18 + i * 18, 0.73, lantern('gold'))),
    ),
  horseSamurai: (v, s) => horse(v, s) + place(61, 41, 0.4, mask('sand')) + rect(44, 53, 35, 14, 'silk'),
  dance: dancer,
  snowStatue: (_, s) =>
    night(s) +
    rect(0, 95, 128, 33, 'snow') +
    repeat(
      3,
      (i) =>
        rect(20 + 30 * i, i % 2 ? 29 : 54, 25, i % 2 ? 75 : 50, 'snow') +
        path(`M${14 + 30 * i} ${i % 2 ? 35 : 60}l19 -26 19 26Z`, 'ice'),
    ),
  kiriko: (_, s) => night(s) + place(64, 53, 3.4, lantern('gold')) + float,
  lanternCrown: (_, s) => dancer('', s) + place(64, 23, 1.6, lantern('gold')),
  tanabata: (_, s) =>
    sky(s) +
    hills +
    repeat(5, (i) =>
      place(
        i * 28 + 7,
        22 + ((i * 23) % 32),
        0.9,
        repeat(4, (j) => rect(j * 6 - 12, 6, 5, 55 + j * 3, ['silk', 'blossom', 'ice', 'gold'][j]!, 1)) +
          oval(0, 0, 15, 15, i % 2 ? 'silk' : 'gold'),
      ),
    ),
  taikoDance: (_, s) =>
    dancer('', s) +
    oval(86, 98, 25, 25, 'silk') +
    oval(86, 98, 21, 21, 'sand') +
    line('M57 79L86 98', '#99432d', 5),
  danjiri: parade,
  festivalFloat: parade,
  kagura: (_, s) => night(s) + costume('silk') + place(64, 56, 1, mask('snow')),
  kite: (_, s) =>
    sky(s) +
    hills +
    path('M15 44L69 13L112 50L60 96Z', 'silk') +
    line('M15 44L112 50M69 13L60 96Q58 107 105 120', '#f9d678', 3) +
    place(64, 47, 0.53, mask('sand')),
  pinwheels: (_, s) =>
    field(s) +
    repeat(3, (i) =>
      place(i * 42 + 21, i % 2 ? 46 : 68, i % 2 ? 1.5 : 0.91, line('M0 0V55', '#865b4a', 3) + pinwheel),
    ),
  dog: (_, s) =>
    field(s) +
    oval(64, 96, 27, 17, 'wood') +
    face('sand', path('M32 53Q27 25 35 19L54 39ZM96 53Q101 25 93 19L74 39Z', 'sand')),
  crane: (_, s) => field(s) + bird('snow', 'silk'),
  ibis: (_, s) => field(s) + bird('blossom', 'silk'),
  dolphin: (_, s) =>
    water(s) +
    path(
      'M12 65Q19 35 54 37L70 18L69 36Q97 44 107 77L120 89Q100 96 87 76L99 77Q71 45 51 64L57 80L36 67Z',
      'ice',
    ) +
    eye(30, 51),
  horse,
  monkey: (_, s) =>
    water(s) +
    oval(32, 61, 17, 17, 'wood') +
    oval(96, 61, 17, 17, 'wood') +
    face('wood', oval(64, 66, 28, 23, 'silk')),
  deer: (_, s) =>
    field(s) +
    line('M50 49L30 28L25 11M34 30L41 16M78 49L98 28L103 11M94 30L87 16', '#764938', 5) +
    face('wood', oval(25, 49, 14, 8, 'wood') + oval(103, 49, 14, 8, 'wood')),
  seaTurtle: (_, s) =>
    water(s) +
    repeat(4, (i) => place(64, 74, 1, oval(0, -35, 9, 19, 'pine'), i * 90 + 45)) +
    oval(25, 73, 16, 13, 'lawn') +
    oval(69, 73, 41, 32, 'pine') +
    path('M45 68L62 52L85 56L93 74L77 90L57 86Z', 'lawn') +
    eye(19, 69),
  mudskipper: (_, s) => water(s) + oval(64, 111, 102, 27, 'wood') + fish,
  dinosaur: (_, s) =>
    field(s) +
    oval(66, 78, 32, 22, 'pine') +
    line('M50 78Q22 63 32 30M50 82V104M80 82V105', '#56aa70', 12) +
    oval(29, 33, 18, 12, 'lawn') +
    eye(30, 32) +
    path('M76 79L119 42Q108 86 86 87Z', 'pine'),
  ninja: (_, s) =>
    night(s) +
    costume('roof') +
    oval(64, 62, 37, 34, 'roof') +
    rect(35, 53, 58, 17, 'sand', 8) +
    eye(50, 61) +
    eye(78, 61) +
    line('M38 44L13 24', '#f35a4a', 6),
  ukai: (_, s) =>
    night(s) +
    sea(79, 'roof') +
    place(36, 52, 0.6, bird('roof', 'stone')) +
    place(93, 76, 1.5, lantern('silk')),
  puppet: dancer,
  kappa: (_, s) => water(s) + face('lawn', oval(64, 32, 24, 6, 'gold')) + oval(64, 80, 17, 7, 'gold'),
  ainu: (_, s) =>
    field(s) +
    place(
      64,
      97,
      1.2,
      path('M-40 0V-30L0 -62L40 -30V0Z', 'wood') +
        path('M-48 -22L0 -71L48 -22L0 -38Z', 'sand') +
        rect(-10, -23, 20, 23, 'roof'),
    ) +
    place(18, 114, 1.2, tree()),
};
