import type { CostumeView } from './costumes';
import { mirrorRows, paint, type Grid } from './grid';
import { NQ } from './palette';

/** Small sprites are drawn facing left before the whole frame is mirrored. */
export function paintBarberHair(
  grid: Grid,
  view: CostumeView,
  style: number,
  hair: string,
  shade: string,
): void {
  const colors = { H: hair, h: shade, T: NQ.teal, G: NQ.gold };
  const side = view === 'side';
  const pair = (rows: string[], x: number, y: number) => {
    paint(grid, rows, colors, x, y);
    if (!side) paint(grid, mirrorRows(rows), colors, grid[0]!.length - x - rows[0]!.length, y);
  };
  switch (style) {
    case 4:
      if (view === 'back') {
        paint(
          grid,
          [
            '..HH..',
            '.HHHH.',
            '.hHHH.',
            'TGTTHh',
            '.HHHHh',
            '.hHHHh',
            '.HHHH.',
            'HHHHh.',
            'HHHh..',
            'hHH...',
            '.hHH..',
            '..hh..',
          ],
          colors,
          9,
          8,
        );
      } else {
        paint(
          grid,
          [
            '..HHH...',
            '.HHHHH..',
            'TGhHHHH.',
            'TThhHHh.',
            '...hHHH.',
            '....HHHh',
            '....hHHh',
            '.....hHH',
            '......hh',
          ],
          colors,
          side ? 15 : 12,
          7,
        );
      }
      break;
    case 5:
      pair(
        ['.HHH..', 'TGHHH.', 'TThHHh', '..hHHh', '...HHh', '...HHh', '..HHH.', '..hHHh', '...hHH', '....hh'],
        16,
        11,
      );
      break;
    case 6:
      paint(
        grid,
        ['..HHHH..', '.HHHHHH.', 'HHHhHHHh', 'HHhHHHHh', '.hHHHHh.', '..TTGT..'],
        colors,
        side ? 10 : 8,
        5,
      );
      break;
    case 7:
      pair(
        ['HHH..', 'HHHH.', 'hHHHh', '.HHHh', 'HHHh.', 'hHHH.', '.HHHh', 'HHHh.', 'hHH..', '.hHH.'],
        side ? 15 : 16,
        12,
      );
      if (view === 'back')
        paint(grid, ['HHhHHHhHHH', 'hHHhHHHhHh', '.hh.HH.hh.', '.....h....'], colors, 7, 17);
  }
}

// Draw the locks in 2px clusters, with fine outlines to match the 96px cel.
const pony = [
  '......ooooooo......',
  '....ooHHHHHHHoo....',
  '...oHLLLHHHHHHHo...',
  '..oHLLHHHHHhhHHHo..',
  '.oHHHHHhhHHHHhhHo..',
  '.oHHhhhhhHHHHHhHho.',
  'oHhhoohoohHHHHhHho.',
  'ohho..o..ohHHHhHho.',
  '.oo......ohHLLHhho.',
  '.........ohLLHHHho.',
  '.........ohHHHhHho.',
  '........ohHHHHhHho.',
  '........ohHHHhHHho.',
  '.......ohHHHHhHhho.',
  '.......ohHHHhHHhho.',
  '.......ohhHHhHHhho.',
  '.......ohhHHhHHHho.',
  '.......ohhHHHhHHHo.',
  '........ohhHHhhHHho',
  '........ohhHHHhhHho',
  '.........ohhhHhoohh',
  '..........ohhhho..o',
  '............oohho..',
  '..............ooo..',
];

const tail = [
  '....oooo.....',
  '...oHHHHoo...',
  '..oHLLLHHHo..',
  '.oHLLHHhHHo..',
  '.oHHHhHHhHho.',
  '..ohhHHHhHho.',
  '...ohHHHHHho.',
  '...ohHHHLHho.',
  '...ohHHLLHho.',
  '...ohHLHHHho.',
  '...ohHHHhHho.',
  '..ohHHHHhHho.',
  '..ohHHHhHhho.',
  '..ohHHHhHHhho',
  '..ohhHHhHHHho',
  '...ohHHHhHHho',
  '...ohhHHhhHho',
  '....ohhHHhoho',
  '.....ohhhho.o',
  '.......oohho.',
  '.........ooo.',
];

const bun = [
  '.....oooooo.....',
  '...ooHHHHHHoo...',
  '..oHLLHHHHHHHo..',
  '.oHLLHHHhhhhHho.',
  '.oHHHhhHHHHhHho.',
  'oHHHhHHHLLHHhHho',
  'oHHhHHLHHHHHhHho',
  'ohHhHHHHHHHhhHho',
  '.ohHhHHHHHhhHho.',
  '.ohhHHhhhhhHhho.',
  '..oohhHHHHhhoo..',
  '....oohhhhoo....',
  '......oooo......',
];

const curl = [
  '..oooo.....',
  '.oHHHHoo...',
  'oHLLHHHHo..',
  'oHHHHhHHho.',
  '.ohhHHhHho.',
  '..ohHHhHho.',
  '..oHHHhho..',
  '.oHLHhho...',
  'oHLHHhho...',
  'oHHHhHHho..',
  'ohHHHhHHho.',
  '.ohhHHhHho.',
  '..ohhHHHho.',
  '...ohHHho..',
  '..ohHHHo.o.',
  '..ohHHHooho',
  '...ohHHHhho',
  '....ohhhho.',
  '.....oooo..',
];

const band = ['.ooo..', 'oTTAoo', 'oTTGGo', '.ooGo.', '...o..'];

/** Pose 0–11 follows the walking sheet, 12–14 are attack, hurt and victory. */
export function paintBarberHairDetail(
  ctx: Pick<
    CanvasRenderingContext2D,
    | 'save'
    | 'restore'
    | 'clearRect'
    | 'translate'
    | 'scale'
    | 'fillStyle'
    | 'fillRect'
    | 'globalCompositeOperation'
  >,
  style: number,
  hair: string,
  pose: number,
): void {
  const back = pose >= 9 && pose < 12;
  const side = (pose >= 3 && pose < 9) || pose === 12 || pose === 13;
  const right = pose >= 6 && pose < 9;
  const center = pose === 14 ? 48 : side ? 49 : 50;
  const channels = [1, 3, 5].map((at) => parseInt(hair.slice(at, at + 2), 16));
  const tone = (amount: number, lift = 0) =>
    `rgb(${channels.map((c) => Math.round(c * amount + lift)).join(',')})`;
  const palette: Record<string, string> = {
    o: '#130e1b',
    h: tone(0.55),
    H: tone(0.92),
    L: tone(0.79, 53),
    A: NQ.aqua,
    T: NQ.teal,
    G: NQ.gold,
  };
  const draw = (rows: string[], x: number, y: number, flip = false) => {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const color = palette[row[dx]!];
        if (!color) continue;
        ctx.fillStyle = color;
        const px = x + (flip ? row.length - 1 - dx : dx) * 2;
        const py = 30 + y + dy * 2;
        if (row[dx] === 'o') {
          const left = !!row[dx - 1] && row[dx - 1] !== '.';
          const right = !!row[dx + 1] && row[dx + 1] !== '.';
          const above = rows[dy - 1]?.[dx];
          const below = rows[dy + 1]?.[dx];
          if (left !== right) {
            const edge = Number(left !== flip);
            ctx.fillRect(px + edge, py, 1, 2);
            ctx.fillStyle = palette.h!;
            ctx.fillRect(px + 1 - edge, py, 1, 2);
            continue;
          }
          if ((!above || above === '.') && below && below !== '.') {
            ctx.fillRect(px, py, 2, 1);
            ctx.fillStyle = palette.h!;
            ctx.fillRect(px, py + 1, 2, 1);
            continue;
          }
        }
        ctx.fillRect(px, py, 2, 2);
      }
    });
  };
  ctx.save();
  if (right) {
    ctx.translate(96, 0);
    ctx.scale(-1, 1);
  }
  // The front and side tails tuck behind the head, the rear ponytail lies over it.
  const bob = pose % 3 === 2 ? -2 : 0;
  // The high tie and the bun replace the loose forelock in the source art.
  if (style === 4 || style === 6) ctx.clearRect(30, 30, 36, 16 + bob);
  if (style === 4 && back) {
    draw(tail, center - 13, 12 + bob, true);
    draw(band, center - 6, 15 + bob);
  } else if (style === 4) {
    ctx.globalCompositeOperation = 'destination-over';
    draw(pony, center + (side ? 2 : -4), 2 + bob);
    ctx.globalCompositeOperation = 'source-over';
    draw(band, center + (side ? 3 : -5), 12 + bob);
  } else if (style === 6) {
    const x = center + (side ? 6 : 0);
    draw(bun, x - 16, -7 + bob);
    draw(band, x - 6, 12 + bob);
  } else if (style === 5 || style === 7) {
    const twin = style === 5;
    for (const sign of side ? [1] : [-1, 1]) {
      ctx.globalCompositeOperation = 'destination-over';
      const rows = twin ? tail : curl;
      draw(rows, center + sign * (twin ? 23 : 19) - rows[0]!.length, (twin ? 19 : 31) + bob, sign === -1);
      if (twin) {
        ctx.globalCompositeOperation = 'source-over';
        draw(band, center + sign * 19 - 6, 22 + bob, sign === -1);
      }
    }
  }
  ctx.restore();
}
