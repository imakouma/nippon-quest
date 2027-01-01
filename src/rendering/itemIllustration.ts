import type { ItemShape, Pal as Colors } from './itemIconGrid';
import { NQ } from './palette';

// Small collectible portraits share a light source at the upper left. SVG keeps
// highlights smooth in the 24px inventory list and the much larger discovery card.
const {
  white,
  cream,
  paper,
  brown,
  leaf,
  forest,
  ink,
  red,
  gold,
  tan,
  sand,
  silver,
  ice,
  night,
  sky,
  brick,
} = NQ;

function paint(color: string) {
  return 'url(#c' + color.slice(1) + ')';
}

function enamel(color: string) {
  const rgb = Number.parseInt(color, 16);
  function tint(fraction: number) {
    const channels = [16, 8, 0].map((shift) =>
      Math.round(((rgb >> shift) & 255) * (1 - Math.abs(fraction)) + Math.max(fraction, 0) * 255),
    );
    return 'rgb(' + channels.join(',') + ')';
  }
  return (
    '<radialGradient id="c' +
    color +
    '" cx=".34" cy=".22" r=".85">' +
    '<stop stop-color="' +
    tint(0.37) +
    '"/><stop offset=".4" stop-color="#' +
    color +
    '"/>' +
    '<stop offset=".86" stop-color="' +
    tint(-0.34) +
    '"/><stop offset="1" stop-color="' +
    tint(-0.11) +
    '"/></radialGradient>'
  );
}
function oval(color: string, x: number, y: number, rx: number, ry = rx) {
  return (
    '<ellipse fill="' + paint(color) + '" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"/>'
  );
}
function tile(color: string, x: number, y: number, w: number, h: number, r = 4) {
  return (
    '<rect fill="' +
    paint(color) +
    '" x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '"/>'
  );
}
function form(color: string, d: string) {
  return '<path fill="' + paint(color) + '" d="' + d + '"/>';
}
function line(color: string, width: number, d: string) {
  return '<path fill="none" stroke="' + color + '" stroke-width="' + width + '" d="' + d + '"/>';
}
function repeat(n: number, paint: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => paint(i)).join('');
}
function group(transform: string, parts: string) {
  return '<g transform="' + transform + '">' + parts + '</g>';
}
function turn(angle: number, parts: string) {
  return group('rotate(' + angle + ' 50 50)', parts);
}
const gloss = '#ffffffa6';
const shade = '#1a142846';
const stem = line(brown, 6, 'M49 38Q45 24 51 12');
const sprig = form(leaf, 'M48 25Q51 3 80 7Q70 31 48 25') + line(forest, 2, 'M48 25L69 13');
const foliage = form(leaf, 'M50 56Q15 52 11 18Q36 20 46 38Q31 14 48 6Q64 21 54 40Q63 13 88 17Q77 55 50 56');
const shine = line(gloss, 6, 'M25 50Q25 40 35 36');
const eye = (x: number, y: number) => oval(ink, x, y, 4, 5) + oval(white, x - 1, y - 2, 1.5);
const star = form(cream, 'M50 29L56 43L71 45L60 56L62 72L50 64L36 72L39 56L28 45L43 43Z');

function produce(shape: ItemShape, { a, b, c }: Colors, id: string) {
  switch (shape) {
    case 'fruit': {
      const apple = form(a, 'M49 29C14 9 3 48 21 79Q31 96 50 89Q70 96 82 74C98 34 75 16 49 29');
      if (id.includes('ringo'))
        return (
          apple +
          line(shade, 4, 'M40 30Q49 36 58 30') +
          stem +
          sprig +
          line(gloss, 7, 'M26 45Q27 37 34 35') +
          oval(white, 24, 54, 2.2) +
          line('#ffe9d44a', 3, 'M68 83Q76 78 78 70')
        );
      if (id.includes('mango')) return turn(18, oval(a, 46, 56, 30, 38) + stem + sprig + shine);
      return oval(a, 50, 56, 37, 35) + stem + sprig + shine;
    }
    case 'peach':
      return (
        sprig +
        form(a, 'M49 13Q53 24 74 32C112 56 74 101 43 89C8 84 0 44 32 29Z') +
        line('#bd416684', 3, 'M44 25C70 32 71 75 47 86') +
        shine
      );
    case 'citrus':
      return (
        oval(a, 50, 56, 39, 34) +
        sprig +
        line(forest, 4, 'M44 26l7 1') +
        shine +
        line('#fff3a3a6', 2, 'M62 66h1m-9 6h1m7 4h1')
      );
    case 'pine':
      return (
        foliage +
        oval(a, 50, 61, 27, 32) +
        line(shade, 3, 'M30 42L70 79M24 57L58 89M41 34L75 64M30 79L70 42M24 64L58 34M41 89L75 57')
      );
    case 'grape':
      return (
        stem +
        sprig +
        oval(a, 50, 81, 13) +
        oval(a, 38, 62, 15) +
        oval(a, 63, 62, 15) +
        oval(a, 27, 40, 15) +
        oval(a, 75, 40, 14) +
        oval(a, 51, 36, 16) +
        oval(a, 49, 54, 14)
      );
    case 'cherry':
      return (
        line(forest, 5, 'M27 60Q51 40 54 16Q56 36 72 62') +
        sprig +
        oval(a, 28, 63, 21) +
        oval(a, 70, 70, 21) +
        line(gloss, 4, 'M18 58l4-5m39 12l4-5')
      );
    case 'strawberry':
      return (
        form(a, 'M17 49C11 13 90 13 83 49Q74 81 50 94Q22 78 17 49') +
        form(leaf, 'M50 24Q72 3 77 16L62 25L83 34L58 33L53 46L40 34L20 36L31 24L18 14L41 21L47 6Z') +
        repeat(4, (i) => repeat(4 - i, (j) => oval(cream, 28 + i * 7 + j * 14, 45 + 11 * i, 1.7, 3)))
      );
    case 'melon':
      return (
        oval(a, 50, 56, 37, 36) +
        line(b, 3, 'M17 44L60 86M30 30L77 77M48 24L82 55M22 76L70 29M39 87L82 44M16 56L48 24') +
        line(forest, 6, 'M35 11Q51 16 67 10M51 13L51 24')
      );
    case 'watermelon':
      return turn(
        -16,
        form(a, 'M5 56Q50 -31 95 56C89 105 13 105 5 56') +
          form(cream, 'M5 56L50 10L95 56C86 90 14 90 5 56') +
          form(red, 'M9 52L50 10L91 52C82 82 18 82 9 52') +
          line(ink, 4, 'M30 50l2-3m16 10v-4m18-6l2 3M48 33v2'),
      );
    case 'olive':
      return sprig + turn(18, oval(a, 37, 54, 18, 27) + oval(b, 65, 62, 18, 27)) + shine;
    case 'root':
    case 'longveg':
    case 'wasabi':
      return turn(
        25,
        foliage +
          form(a, 'M31 44Q46 25 65 43C75 56 54 82 46 94C39 80 23 68 31 44') +
          line(shade, 3, 'M57 51h8M30 60h10M47 72h9'),
      );
    case 'tuber':
    case 'potato':
      return turn(
        35,
        oval(a, 49, 50, shape === 'potato' ? 31 : 22, 42) +
          line(shade, 4, 'M32 43h3M48 65h2M57 26h2') +
          line(gloss, 4, 'M38 28l2-3'),
      );
    case 'lotus':
      return (
        oval(b, 50, 58, 39, 34) +
        oval(a, 50, 48, 39, 35) +
        repeat(7, (i) => turn((i * 360) / 7, oval(b, 50, 26, 6, 8))) +
        oval(b, 50, 48, 6)
      );
    case 'onion':
      return (
        line(forest, 5, 'M50 32L42 10M50 32L55 8') +
        form(a, 'M48 15C37 32 13 38 14 61C14 100 89 100 86 61C85 36 58 37 48 15') +
        line(b, 3, 'M46 29Q18 63 44 83M54 28Q82 58 58 84')
      );
    case 'leafy':
      return (
        oval(a, 50, 51, 41, 39) +
        line(forest, 4, 'M48 87Q25 78 30 40M48 87Q90 55 61 23M12 48Q42 45 51 81') +
        line(b, 5, 'M21 28Q39 30 51 58Q56 28 71 30M50 80Q68 59 85 61')
      );
    case 'negi':
      return turn(
        27,
        repeat(3, (i) => tile(a, 30 + 14 * i, 20, 12, 72) + tile(b, 30 + 14 * i, 8 + i * 5, 12, 38)) +
          tile(red, 28, 50, 45, 11),
      );
    case 'strips':
      return turn(
        23,
        repeat(5, (i) => tile(a, 17 + i * 13, 10 + (i % 2) * 8, 12, 73, 6)),
      );
    case 'cluster':
      return repeat(3, (i) => oval(a, 30 + i * 21, i === 1 ? 33 : 63, 20, 23));
    case 'mushroom':
      return (
        tile(b, 35, 37, 30, 55, 12) +
        form(a, 'M7 49C14 -3 87 -3 93 49Q84 66 7 49') +
        oval(sand, 50, 51, 41, 9) +
        line(gloss, 5, 'M23 36l7-8')
      );
    case 'herb':
      return /hana|benibana|komakusa/.test(id)
        ? repeat(5, (i) => turn(i * 72, oval(a, 50, 28, 15, 19))) + oval(gold, 50, 50, 12)
        : line(forest, 6, 'M28 91L61 19') +
            form(
              a,
              'M41 67Q-6 33 30 16Q48 37 41 67M43 58Q39 3 79 9Q77 43 43 58M36 75Q54 33 91 57Q74 80 36 75',
            ) +
            line(c, 2, 'M37 68L27 34M39 68L73 57M44 57L66 22');
  }
}

function seafood(shape: ItemShape, { a, b }: Colors) {
  switch (shape) {
    case 'fish':
      return turn(
        -15,
        form(a, 'M69 49L94 31L90 51L94 73L67 55M31 31L57 13L62 32M43 70L62 82L66 62') +
          form(a, 'M5 49Q35 1 79 49Q50 92 5 49') +
          form(b, 'M5 49Q36 65 79 49Q52 91 5 49') +
          line(sky, 3, 'M35 39Q47 34 60 40') +
          form(b, 'M32 49L48 44L41 55') +
          oval(white, 22, 43, 7) +
          eye(21, 43),
      );
    case 'smallfish':
      return turn(
        -21,
        repeat(3, (i) =>
          group(
            'translate(' + i * 9 + ' ' + (i * 23 + 22) + ')',
            oval(a, 31, 0, 24, 9) + form(silver, 'M48 0L63 -8L63 8Z') + eye(16, 0),
          ),
        ),
      );
    case 'fugu':
      return (
        form(a, 'M75 49L96 32V69Z') +
        oval(a, 44, 49, 37, 34) +
        form(b, 'M7 50Q32 58 81 49C79 96 8 92 7 50') +
        eye(25, 40) +
        oval(ink, 51, 31, 4) +
        oval(ink, 63, 44, 3) +
        oval(ink, 41, 43, 2.5)
      );
    case 'eel':
      return turn(
        18,
        tile(a, 27, 9, 44, 82, 17) +
          repeat(5, (i) => line(brown, 4, 'M30 ' + (23 + i * 13) + 'q18 8 38 1')) +
          line(gloss, 3, 'M40 17V73'),
      );
    case 'crab':
      return (
        line(
          red,
          6,
          'M23 50L14 23M77 50L86 23M31 48L13 45L7 51M31 55L11 60L9 70M32 68L18 76L18 84M69 48L87 45L93 51M69 55L89 60L91 70M68 68L82 76L82 84',
        ) +
        form(a, 'M16 35Q0 30 8 10L16 21L27 10Q34 28 16 35M84 35Q100 30 92 10L84 21L73 10Q66 28 84 35') +
        oval(a, 50, 55, 32, 22) +
        eye(38, 36) +
        eye(62, 36) +
        line(gloss, 3, 'M31 52Q44 45 60 49')
      );
    case 'shrimp':
      return (
        form(
          a,
          'M47 66Q78 58 65 41Q55 25 31 40L10 39L23 29L11 18Q76 -6 87 44Q89 75 48 80L21 90Q14 83 29 77Q8 68 29 61Z',
        ) +
        eye(35, 21) +
        line(b, 4, 'M55 30L56 12M68 40L81 31M68 54L84 62M54 66L62 78') +
        line(brick, 3, 'M22 35Q8 59 43 53')
      );
    case 'shell':
      return (
        form(a, 'M35 82Q-7 53 12 36Q9 23 26 23Q31 11 42 14Q52 5 62 16Q78 12 79 28Q96 32 92 46L67 82Z') +
        line(b, 4, 'M41 72L19 38M46 70L34 26M51 66V20M56 70L68 26M61 72L82 38') +
        tile(b, 30, 77, 42, 9)
      );
    case 'squid':
    case 'octopus':
      return (
        repeat(4, (i) => line(a, 9, 'M' + (30 + i * 13) + ' 55q-8 16 2 28')) +
        (shape === 'squid'
          ? form(a, 'M15 41L50 5L85 41L73 43L70 61H30L27 43Z')
          : oval(a, 50, 37, 32, 30) + oval(red, 50, 55, 11, 8) + oval(night, 50, 55, 6, 4)) +
        oval(white, 37, 43, 7) +
        oval(white, 63, 43, 7) +
        eye(38, 43) +
        eye(62, 43)
      );
    case 'seaweed':
      return repeat(3, (i) =>
        group(
          'translate(' + i * 24 + ' ' + (i === 1 ? 0 : 5) + ')',
          form(a, 'M18 82Q4 79 19 54Q-4 17 21 9Q37 19 30 45Q40 75 18 82') +
            line(leaf, 3, 'M20 80Q26 54 21 20'),
        ),
      );
    case 'nori':
      return turn(
        14,
        tile(forest, 21, 13, 57, 75) +
          tile(a, 26, 17, 57, 75) +
          tile(b, 26, 42, 57, 23) +
          line(leaf, 3, 'M32 31L58 24M44 78L73 72') +
          oval(red, 54, 53, 9),
      );
  }
}

const plate = oval(silver, 50, 69, 45, 19) + oval(white, 50, 65, 45, 18) + oval(NQ.cloud, 50, 64, 33, 11);
function bowl(color: string) {
  return (
    tile(color, 32, 72, 36, 16, 5) +
    form(color, 'M9 44C8 92 92 92 91 44Z') +
    line(gloss, 3, 'M14 55Q51 73 86 55') +
    oval(white, 50, 42, 42, 15)
  );
}
function cuisine(shape: ItemShape, { a, b, c }: Colors) {
  switch (shape) {
    case 'riceBowl':
      return (
        bowl(b) +
        oval(a, 50, 38, 36, 16) +
        repeat(6, (i) => oval(paper, 23 + i * 10, 35 - (i % 3) * 3, 5, 3)) +
        oval(red, 50, 28, 9, 7)
      );
    case 'soupBowl':
      return (
        bowl(b) +
        oval(c, 50, 41, 37, 12) +
        oval(a, 36, 41, 10, 7) +
        oval(a, 55, 35, 10, 5) +
        tile(leaf, 61, 39, 13, 6) +
        oval(NQ.orange, 51, 45, 6, 4)
      );
    case 'noodle':
      return (
        bowl(b) +
        oval(c, 50, 41, 38, 12) +
        repeat(3, (i) => line(a, 3, 'M20 ' + (39 + i * 4) + 'q7 -8 18 -1t19 0t19 0')) +
        oval(white, 64, 34, 12, 9) +
        oval(gold, 64, 35, 7, 6) +
        line(tan, 4, 'M28 32L74 8M43 35L86 12')
      );
    case 'sushi':
      return turn(
        -16,
        tile(white, 16, 39, 68, 38, 16) +
          tile(a, 7, 24, 86, 30, 15) +
          line(b, 5, 'M39 27L27 50M60 27L48 50M78 28L66 50'),
      );
    case 'steak':
      return turn(
        -18,
        form(b, 'M8 51Q11 19 39 17C54 16 91 31 91 63Q87 96 57 77Q47 69 29 72Q5 74 8 51') +
          form(a, 'M14 51Q18 18 44 24C61 28 98 51 79 70Q69 79 59 69Q53 62 30 66Q12 69 14 51') +
          oval(c, 32, 42, 10, 8) +
          line(b, 3, 'M53 33Q62 43 55 61M53 46Q68 41 74 49'),
      );
    case 'tongue':
      return (
        plate +
        repeat(3, (i) => turn(-24, oval(b, 30 + i * 20, 50, 19, 24) + oval(a, 32 + i * 20, 48, 17, 22)))
      );
    case 'drumstick':
      return turn(
        39,
        tile(b, 43, 48, 14, 38) +
          oval(b, 42, 85, 8) +
          oval(b, 58, 85, 8) +
          form(a, 'M24 41C14 -4 86 -4 76 41L64 68Q51 76 36 68Z') +
          line(gloss, 5, 'M33 32Q34 23 43 21'),
      );
    case 'gyoza':
      return (
        plate +
        repeat(3, (i) =>
          group(
            'translate(' + i * 19 + ' ' + i * 5 + ')',
            form(a, 'M12 62Q18 10 49 56Q33 66 12 62') + line(b, 3, 'M20 48l4 5m3-11l4 8m3-6l3 5'),
          ),
        )
      );
    case 'plateDisc':
      return (
        plate +
        oval(a, 50, 54, 37, 19) +
        oval(b, 50, 46, 34, 14) +
        line(c, 3, 'M22 45Q56 26 73 42L29 51L71 50L47 57')
      );
    case 'plateBalls':
      return (
        plate +
        repeat(3, (i) =>
          group(
            'translate(' + [44, 28, 62][i] + ' ' + [37, 57, 54][i] + ')',
            oval(a, 0, 0, 17) +
              oval(b, 0, -5, 16, 10) +
              line(cream, 3, 'M-12 -4l9 -7L-5 0L9 -9') +
              line(c, 3, 'M8 -4l3 2M3 -15l-3 2'),
          ),
        )
      );
    case 'skewer':
      return turn(30, line(tan, 5, 'M50 90V16') + repeat(3, (i) => oval(a, 50, 21 + i * 21, 18, 14)));
    case 'tanpo':
      return turn(
        26,
        line(tan, 6, 'M50 95V30') +
          tile(a, 32, 10, 35, 66, 12) +
          line(b, 5, 'M37 28l19 6M44 45l16 5M41 57l12 4'),
      );
    case 'castella':
    case 'block':
      return (
        form(a, 'M11 32L42 16L89 24L89 70L59 85L11 77Z') +
        form(b, 'M11 32L42 16L89 24L59 41Z') +
        form(tan, 'M59 41L89 24V70L59 85Z') +
        line(shade, 3, 'M15 72L54 78')
      );
    case 'cracker':
      return (
        oval(a, 50, 53, 38) +
        oval(sand, 50, 48, 38) +
        tile(b, 30, 56, 40, 31) +
        line(tan, 4, 'M25 36h1m8-9h1m26 12h1m-12-17h1')
      );
    case 'mochi':
      return (
        plate +
        oval(white, 35, 52, 22, 17) +
        oval(white, 64, 56, 21, 17) +
        oval(a, 42, 43, 28, 15) +
        oval(a, 64, 47, 19, 11)
      );
    case 'kamaboko':
      return (
        tile(tan, 10, 71, 82, 9) +
        form(a, 'M14 72Q13 16 60 17Q88 17 88 53L74 72Z') +
        form(white, 'M18 72Q19 31 45 31Q70 32 70 72Z') +
        line(NQ.blush, 4, 'M56 60Q44 41 37 57T50 63')
      );
    case 'milk':
      return (
        form(white, 'M20 85V32L34 13H65L79 31V85Z') +
        tile(a, 32, 7, 35, 10) +
        form(a, 'M20 32Q42 24 62 32V85H20Z') +
        oval(white, 42, 52, 12, 14) +
        line(ice, 4, 'M30 75H54')
      );
    case 'pod':
      return turn(34, tile(a, 31, 8, 38, 85, 19) + repeat(3, (i) => oval(b, 50, 27 + i * 23, 13, 12)));
    case 'beans':
      return bowl(b) + repeat(9, (i) => oval(a, 25 + (i % 3) * 21, 24 + Math.floor(i / 3) * 10, 11, 8));
    case 'peanut':
      return turn(
        33,
        form(a, 'M29 25Q30 7 50 7Q79 9 65 41C58 53 80 60 71 78Q52 106 31 80Q23 66 35 43Z') +
          line(shade, 3, 'M35 25l26 8M42 15l-4 17M58 17l-6 22M35 63l30 8M40 77l19 5M48 55l-8 24M62 60l-6 23'),
      );
  }
}

function talisman(id: string, { a, b }: Colors) {
  let emblem: string;
  if (id.endsWith('sansu'))
    emblem =
      tile(b, 32, 39, 36, 27) +
      tile(cream, 35, 42, 30, 21) +
      repeat(
        3,
        (i) =>
          line(b, 2, 'M' + (40 + i * 10) + ' 43v18') +
          oval(b, 40 + i * 10, 48, 4, 3) +
          oval(b, 40 + i * 10, 57, 4, 3),
      );
  else if (id.endsWith('rika'))
    emblem =
      line(b, 4, 'M43 37H57M46 38V46L35 62Q32 67 38 67H62Q67 67 65 62L54 46V38') +
      form(b, 'M37 64L43 55L58 56L64 64Z');
  else if (id.endsWith('seikatsu'))
    emblem = line(b, 4, 'M34 53L50 39L66 53M39 50V66H61V50') + form(forest, 'M50 65Q37 50 51 57Q63 49 50 65');
  else if (id.endsWith('shakai'))
    emblem = line(b, 3, 'M33 41L45 37L56 43L67 39V64L56 68L45 62L33 66ZM45 38V61M56 45V67');
  else if (id.endsWith('kokugo'))
    emblem = line(b, 7, 'M58 39L45 56') + form(ink, 'M42 53Q34 59 35 69Q53 63 49 56Z');
  else if (id.endsWith('eigo'))
    emblem = line(
      b,
      3,
      'M32 42Q40 40 50 46Q60 40 68 42V65Q61 63 50 68Q40 63 32 65ZM50 46V68M36 58L40 49L44 58M37 55H42M56 50H64M56 55H62',
    );
  else emblem = oval(b, 50, 52, 19) + group('translate(10 10) scale(.8)', star);
  return turn(
    10,
    line(b, 6, 'M49 25Q28 13 43 9Q65 5 53 24') +
      form(b, 'M24 30L37 18H63L76 30V90H24Z') +
      form(a, 'M28 32L39 23H61L72 32V85H28Z') +
      oval(b, 50, 28, 6, 3) +
      line(b, 3, 'M33 74H67M37 79H63') +
      emblem,
  );
}

function vessels(shape: ItemShape, p: Colors, id: string) {
  const { a, b, c } = p;
  switch (shape) {
    case 'knowledgeTalisman':
      return talisman(id, p);
    case 'bottle':
      return (
        tile(silver, 38, 15, 24, 20) +
        tile(c, 35, 7, 30, 12) +
        form(a, 'M38 26Q19 33 25 51V80Q26 90 50 90Q75 90 75 80V47Q76 33 62 26Z') +
        tile(b, 24, 48, 51, 24, 3) +
        form(a, 'M50 50Q35 67 50 68Q65 67 50 50') +
        line(gloss, 4, 'M34 44Q33 37 41 34')
      );
    case 'drinkCan':
      return turn(
        12,
        tile(a, 22, 13, 56, 73, 10) +
          oval(silver, 50, 83, 27, 6) +
          tile(a, 22, 42, 56, 39, 6) +
          oval(b, 50, 15, 28, 8) +
          oval(silver, 50, 15, 20, 5) +
          oval(night, 55, 16, 7, 3) +
          line(gloss, 4, 'M32 27V74') +
          form(c, 'M53 28L36 56H49L44 72L66 44H54Z'),
      );
    case 'elixirFlask':
      return (
        tile(b, 40, 8, 20, 24) +
        tile(c, 35, 20, 30, 12) +
        oval(c, 50, 59, 34, 33) +
        form(a, 'M20 53Q42 62 80 48C88 98 12 102 20 53') +
        line(gloss, 5, 'M28 48Q30 42 37 39') +
        group('translate(15 28) scale(.7)', star)
      );
    case 'jar':
    case 'pot':
      return (
        form(a, 'M21 19Q38 30 22 42Q10 53 28 85Q50 94 72 85Q89 53 78 42Q62 30 79 19Z') +
        oval(b, 50, 19, 30, 9) +
        oval(shape === 'jar' ? c : night, 50, 18, 22, 6) +
        line(b, 5, 'M24 49Q50 57 76 49M27 73Q50 80 73 73') +
        repeat(5, (i) => oval(c, 30 + i * 10, 60 + 3 * Math.sin(i * 0.8), 3)) +
        line(gloss, 4, 'M32 46L38 39')
      );
    case 'salt':
      return (
        form(paper, 'M21 10H79L75 27L85 83Q54 93 15 83L25 27Z') +
        line(a, 6, 'M25 19H75M24 78H76') +
        form(a, 'M26 64L48 33L68 58L74 64Z')
      );
    case 'tea':
    case 'glass':
      return (
        form(shape === 'tea' ? b : a, 'M15 24L26 82Q50 94 74 82L85 24Z') +
        oval(white, 50, 23, 35, 12) +
        oval(shape === 'tea' ? a : b, 50, 23, 30, 9) +
        line(cream, 3, 'M26 42L60 84M76 42L42 84M21 51L44 81M78 51L55 81') +
        line(gloss, 5, 'M24 32L30 69')
      );
    case 'lacquer':
      return (
        bowl(a) +
        oval(b, 50, 42, 42, 16) +
        oval(a, 50, 37, 41, 16) +
        tile(c, 39, 14, 22, 14) +
        form(b, 'M30 49Q42 16 68 36Q46 32 30 49') +
        oval(b, 59, 66, 4)
      );
    case 'kettle':
      return (
        line(night, 7, 'M21 49C16 -6 84 -6 79 48') +
        form(a, 'M29 47L4 37L26 71L79 70L95 50L72 46Z') +
        oval(a, 50, 61, 36, 28) +
        oval(b, 50, 40, 31, 9) +
        tile(a, 41, 27, 18, 10) +
        repeat(6, (i) => oval(b, 25 + i * 10, 57, 3)) +
        line(gloss, 3, 'M30 71L35 74')
      );
  }
}

function crafts(shape: ItemShape, { a, b, c }: Colors) {
  switch (shape) {
    case 'paper':
    case 'goldleaf':
      return turn(
        -12,
        tile(brown, 17, 18, 65, 65) +
          tile(sand, 21, 14, 65, 65) +
          tile(a, 16, 10, 65, 65) +
          line(white, 3, 'M21 15V66M26 15H72') +
          (shape === 'paper' ? tile(red, 13, 42, 71, 11) : star),
      );
    case 'stripes':
    case 'cloth':
      return turn(
        12,
        tile(c, 14, 41, 68, 37, 8) +
          tile(a, 14, 15, 68, 49, 8) +
          line(gloss, 4, 'M22 22H70') +
          (shape === 'cloth'
            ? repeat(3, (i) =>
                group(
                  'translate(' + i * 21 + ' 2)',
                  form(b, 'M24 25L32 36L24 48L16 36Z') + oval(a, 24, 36, 3),
                ),
              )
            : line(b, 4, 'M17 31H79M17 41H79M17 51H79')),
      );
    case 'scissors':
      return (
        line(a, 6, 'M25 70L66 14M67 70L32 14') +
        line(silver, 8, 'M45 43L75 9M48 42L26 10') +
        oval(a, 28, 72, 16) +
        oval(night, 28, 72, 9) +
        oval(a, 70, 72, 16) +
        oval(night, 70, 72, 9) +
        oval(gold, 48, 44, 5)
      );
    case 'hina':
    case 'kokeshi':
      return (
        form(a, shape === 'hina' ? 'M43 38L9 79Q50 99 91 79L57 38Z' : 'M37 37L28 83Q50 93 72 83L63 37Z') +
        line(b, 5, 'M35 62L63 71M35 72L63 62') +
        oval(ink, 50, 31, 25) +
        oval(NQ.skinLight, 50, 37, 20, 17) +
        form(night, 'M28 28L44 12L66 17L69 30L48 24Z') +
        eye(42, 36) +
        eye(58, 36) +
        line(brick, 2, 'M47 44Q50 46 53 44')
      );
    case 'daruma':
      return (
        oval(a, 50, 50, 39, 42) +
        oval(paper, 50, 39, 29, 22) +
        eye(38, 38) +
        eye(62, 38) +
        line(night, 4, 'M29 27L44 31M70 27L56 31M34 52L43 48M57 48L66 52') +
        line(b, 5, 'M27 68L32 75M73 68L68 75M41 73H59M50 67V82')
      );
    case 'cow':
      return (
        tile(night, 31, 65, 13, 21) +
        tile(night, 67, 65, 13, 21) +
        tile(a, 32, 33, 61, 40, 15) +
        tile(ink, 50, 31, 24, 17) +
        oval(b, 60, 40, 4) +
        line(b, 6, 'M18 35L10 20M39 33L48 21') +
        oval(a, 28, 49, 22, 26) +
        eye(19, 44) +
        eye(36, 44) +
        oval(night, 26, 60, 14, 8) +
        oval(b, 19, 59, 2) +
        oval(b, 31, 59, 2)
      );
    case 'bear':
      return (
        oval(a, 50, 65, 30, 23) +
        oval(brown, 25, 25, 12) +
        oval(brown, 75, 25, 12) +
        oval(a, 50, 43, 34, 27) +
        eye(37, 40) +
        eye(63, 40) +
        oval(sand, 50, 51, 13, 10) +
        oval(night, 50, 48, 7, 5) +
        oval(b, 50, 70, 35, 9) +
        eye(27, 69)
      );
    case 'fan':
      return turn(
        15,
        tile(tan, 46, 44, 9, 50) +
          oval(a, 50, 38, 39, 31) +
          line(b, 3, 'M50 67L28 34M50 67L73 34M50 67V26') +
          oval(red, 50, 36, 10),
      );
    case 'brush':
      return turn(
        36,
        tile(a, 44, 5, 12, 63) +
          tile(b, 42, 50, 16, 11) +
          form(paper, 'M42 60H58Q69 75 44 93Q35 79 42 60') +
          form(night, 'M39 74Q47 80 60 73L44 93Z'),
      );
    case 'inkstick':
    case 'inkstone':
      return turn(
        18,
        tile(a, 26, 10, 48, 80, 7) +
          tile(b, 31, 17, 38, 63) +
          (shape === 'inkstick'
            ? group('translate(12 13) scale(.76)', form(ink, 'M50 20L70 50L50 80L30 50Z'))
            : oval(ink, 50, 62, 15, 10)),
      );
    case 'abacus':
      return turn(
        -9,
        tile(a, 8, 21, 84, 58) +
          tile(night, 13, 26, 74, 48) +
          repeat(5, (i) =>
            group(
              'translate(' + i * 14 + ' 0)',
              line(gold, 2, 'M22 26V73') + repeat(3, (j) => oval(tan, 22, j * 15 + 34, 7, 5)),
            ),
          ) +
          tile(a, 9, 41, 82, 5, 1),
      );
    case 'koma':
      return (
        form(a, 'M10 33L50 7L90 33L80 86H20Z') +
        line(brown, 3, 'M17 35L50 15L82 35L74 80H25Z') +
        line(ink, 6, 'M32 39H66M36 53H63M50 40V68M30 68H70')
      );
    case 'whisk':
      return (
        tile(a, 41, 7, 18, 39) +
        form(a, 'M37 36H63L83 84Q50 96 17 84Z') +
        repeat(7, (i) => line(b, 3, 'M' + (40 + i * 3) + ' 39L' + (22 + i * 9) + ' 84')) +
        tile(brown, 35, 34, 30, 7)
      );
    case 'pearl':
      return (
        oval(a, 50, 52, 38) +
        oval(b, 63, 66, 12, 9) +
        line(white, 6, 'M24 44Q26 32 39 29') +
        oval(white, 46, 25, 3)
      );
    case 'glasses':
      return (
        line(a, 7, 'M8 57L25 20M91 58L78 19M42 55Q50 46 58 55') +
        oval(a, 26, 59, 22) +
        oval(b, 26, 59, 16) +
        oval(a, 74, 59, 22) +
        oval(b, 74, 59, 16) +
        line(white, 3, 'M16 58l7-8M65 58l7-8')
      );
    case 'bow':
      return turn(30, line(b, 3, 'M32 9V91') + line(a, 7, 'M32 9Q93 50 32 91') + tile(red, 57, 41, 11, 18));
    case 'woodbox':
      return (
        tile(a, 13, 35, 74, 43, 7) +
        oval(a, 50, 71, 37, 15) +
        oval(b, 50, 39, 37, 17) +
        oval(a, 50, 34, 37, 17) +
        line(b, 3, 'M28 30L65 40M33 25L70 34M28 57V77')
      );
    case 'mosaic':
      return turn(
        -14,
        tile(brown, 14, 14, 72, 72) +
          repeat(9, (i) =>
            group(
              'translate(' + (i % 3) * 22 + ' ' + Math.floor(i / 3) * 22 + ')',
              form(i % 2 === 0 ? cream : tan, 'M28 17L39 28L28 39L17 28Z') + oval(brown, 28, 28, 4),
            ),
          ),
      );
    case 'carving':
      return (
        tile(a, 15, 12, 70, 76, 8) +
        form(b, 'M28 69Q23 25 70 24Q80 68 28 69') +
        line(cream, 3, 'M25 78L61 34M49 47V36M37 62L56 56')
      );
  }
}

function supplies(shape: ItemShape, { a, b, c }: Colors, id: string) {
  switch (shape) {
    case 'charcoal':
    case 'incense':
    case 'rush':
      return turn(
        21,
        repeat(5, (i) => tile(a, 26 + i * 10, 10 + (i % 2) * 4, 10, 77)) +
          tile(b, 23, 44, 54, 20) +
          line(cream, 2, 'M26 49H74M26 59H74'),
      );
    case 'lantern':
      return (
        tile(night, 32, 8, 36, 82) +
        tile(a, 18, 16, 64, 66, 25) +
        repeat(5, (i) => line(shade, 2, 'M22 ' + (28 + i * 10) + 'q28 8 56 0')) +
        oval(b, 50, 49, 17, 21) +
        group('translate(20 18) scale(.6)', star)
      );
    case 'necklace':
      return (
        line(sand, 6, 'M50 64C8 61 6 14 50 14C94 14 90 61 50 64') +
        repeat(8, (i) => group('rotate(' + 45 * i + ' 50 39)', oval(a, 50, 13, 7))) +
        oval(gold, 50, 70, 21) +
        oval(b, 50, 70, 16) +
        line(gloss, 4, 'M41 67l4-5')
      );
    case 'amulet':
      return (
        line(b, 6, 'M50 25Q21 6 57 9Q80 17 50 25') +
        form(a, 'M19 39L34 21H66L81 39V88H19Z') +
        line(b, 4, 'M22 42H78M26 80H74') +
        group('translate(15 25) scale(.7)', star)
      );
    case 'ore':
    case 'stone':
      return (
        form(a, 'M8 64L26 22L55 13L86 30L94 68L66 88L23 81Z') +
        form(b, 'M26 22L55 13L86 30L72 39L48 35L19 48Z') +
        form(b, 'M66 88L72 39L86 30L94 68Z') +
        line(gloss, 3, 'M19 57L25 48L46 40')
      );
    case 'log':
      return turn(
        36,
        tile(a, 26, 15, 48, 67, 9) +
          oval(a, 50, 79, 24, 10) +
          line(b, 3, 'M34 35V65M46 40V77M64 30V73') +
          oval(b, 50, 18, 24, 12) +
          oval(a, 50, 18, 15, 8) +
          oval(b, 50, 18, 8, 4),
      );
    case 'shard':
      return id.endsWith('shizuku')
        ? form(a, 'M50 6C49 22 16 39 16 61C16 102 84 102 84 61C84 39 56 19 50 6') +
            line(white, 6, 'M29 61Q28 52 39 42') +
            oval(b, 64, 73, 6)
        : form(a, 'M15 60L31 17L55 7L85 33L71 77L38 92Z') +
            form(b, 'M15 60L31 17L55 7L45 54L38 92ZM38 92L85 33L71 77Z') +
            line(gloss, 3, 'M31 17L45 54L85 33M15 60L45 54');
    case 'fang':
      return (
        form(a, 'M18 8Q48 15 80 24Q74 71 30 93Q44 54 18 8') +
        form(b, 'M77 27Q69 71 30 93Q60 57 58 25Z') +
        line(gloss, 4, 'M34 16L57 22')
      );
    case 'feather':
      return (
        form(a, 'M22 76C15 31 50 10 87 6L74 38L58 45L70 44Q51 78 22 76') +
        form(b, 'M22 76L79 18L73 38L58 45L70 44Q51 78 22 76') +
        line(c, 4, 'M10 89L70 27')
      );
    case 'crate':
      return tile(a, 9, 28, 82, 55) + tile(b, 7, 18, 86, 22) + tile(c, 39, 18, 22, 65);
  }
}

export function itemIllustration(id: string, shape: ItemShape, p: Colors) {
  const art =
    produce(shape, p, id) ??
    seafood(shape, p) ??
    cuisine(shape, p) ??
    vessels(shape, p, id) ??
    crafts(shape, p) ??
    supplies(shape, p, id);
  if (!art) throw new Error('Missing item illustration: ' + shape);
  const colors = new Set(Array.from(art.matchAll(/url\(#c([0-9a-f]{6})\)/gi), (match) => match[1]!));
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round">' +
    '<defs>' +
    Array.from(colors, enamel).join('') +
    '</defs>' +
    '<ellipse cx="51" cy="89" rx="32" ry="5" fill="#11152d" opacity=".2"/>' +
    art +
    '</svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
