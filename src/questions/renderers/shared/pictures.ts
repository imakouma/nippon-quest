/** 作問・レビュー向けの絵。配信する8枚は本編と共通。 */
import {
  GAME_PICTURES,
  eyes,
  illustration,
  leaf,
  shine,
  toPictureSvg,
  toPictureUrl,
  type Picture,
} from './gamePictures';
import type { PictureKey } from './pictureKeys';

export { PICTURE_KEYS, type PictureKey } from './pictureKeys';
export type { Picture } from './gamePictures';

function face(fill: string, ears: string, muzzle: string, eyesY = 32) {
  return illustration(
    `${ears}<ellipse cx="32" cy="35" rx="23" ry="21" fill="${fill}"/><ellipse cx="32" cy="44" rx="11" ry="8" fill="#fff3d8" stroke="none"/>${eyes(22, eyesY, 20)}${muzzle}`,
  );
}
const nose = '<path d="M28 41q4-3 8 0l-4 3ZM32 44q-3 5-6 1m6-1q3 5 6 1" fill="#714445"/>';
const twig = '<path d="M30 17Q38 11 33 5" fill="none" stroke="#805131" stroke-width="4"/>';

export const PICTURES = {
  apple: GAME_PICTURES.apple,
  banana: illustration(
    `<path fill="#ffd44a" d="M9 51Q4 48 6 45Q44 49 44 8l6-3Q74 49 25 56Q16 57 9 51Z"/><path d="M13 49Q48 51 49 15" fill="none" stroke="#fff3aa" stroke-width="4"/><path d="M43 10V4l7-1 1 6ZM9 53l-6-5 3-5 6 4Z" fill="#905038"/>`,
  ),
  grapes: illustration(
    `${twig}${leaf}${[
      [33, 51],
      [23, 40],
      [42, 39],
      [15, 26],
      [49, 25],
      [31, 22],
      [32, 34],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})"><circle r="10" fill="#9262ce"/><circle cx="-3" cy="-3" r="3" stroke="none" fill="#dcb5f8"/></g>`,
      )
      .join('')}`,
  ),
  orange: illustration(
    `<circle cx="32" cy="36" r="23" fill="#ffa92c"/><path d="M17 49Q40 64 52 30Q55 49 39 56Q25 60 17 49" stroke="none" fill="#ed761b"/>${twig}${leaf}${shine}<path d="M41 42h.3m-6 3h.3m8-8h.3" stroke="#cc6120"/>`,
  ),
  peach: illustration(
    `${leaf}<path fill="#ff9a9b" d="M32 12C38 19 57 12 57 36S29 60 24 57C-5 51 6 17 22 18Q30 17 32 12Z"/><path d="M29 56Q48 37 30 21" fill="none" stroke="#dc5365"/>${shine}`,
  ),
  strawberry: illustration(
    `<path d="M8 26C8 9 56 9 56 26Q50 56 32 60Q14 56 8 26Z" fill="#f24b61"/><path d="M32 15Q21 4 11 10L19 17 8 23 25 21 32 29 40 20 55 23 45 15 50 9Q38 6 32 15Z" fill="#6ebd45"/>${twig}<path d="M18 28v2m7 5v2m-4 5v1m10 4v2m5-14v2m10-10v2m-5 12v2" stroke="#fff1ae" stroke-width="3"/>`,
  ),
  lemon: illustration(
    `<path d="M10 39C7 20 30 6 45 12Q56 6 55 20C61 40 36 55 21 52Q5 58 10 39Z" fill="#ffdf42"/><path d="M18 32Q23 20 35 19" stroke="#fff6b5" fill="none" stroke-width="5"/><path d="M25 46Q46 47 50 26" fill="none" stroke="#efaa1a" stroke-width="5"/>`,
  ),
  cherry: illustration(
    `<path d="M16 40Q37 20 36 6L47 44" stroke="#54924c" stroke-width="4" fill="none"/><path d="M36 8Q17 2 12 15Q23 21 36 8" fill="#73bd47"/><circle cx="18" cy="42" r="14" fill="#f33950"/><circle cx="46" cy="45" r="13" fill="#db2550"/><path d="m12 39 3-4m26 6 3-3" stroke="white" stroke-width="4"/>`,
  ),
  melon: illustration(
    `<path d="M19 5q13 5 26 0M32 8v8" stroke-width="5" stroke="#498757" fill="none"/><circle cx="32" cy="36" r="23" fill="#96d066"/><path d="M13 25l28 30M21 17l31 32M34 16l18 18M12 38l16 17M50 25 23 55M42 17 12 49M30 16 11 36M53 36 36 55" stroke="#e8f4b3"/>`,
  ),
  dog: GAME_PICTURES.dog,
  cat: face(
    '#ffa951',
    '<path d="M9 32 7 7 26 17M38 17 57 7 55 32" fill="#ffa951"/>',
    nose + '<path d="M14 38 3 36m11 6L4 45m46-7 11-2m-11 6 10 3M27 17l1 5m9-5-1 5" stroke="#925637"/>',
  ),
  rabbit: face(
    '#fff8ee',
    '<path d="M18 26C-4-2 31-9 29 20M35 20C34-8 66-2 46 26" fill="#fff5e9"/><path d="m20 9 3 8m21-8-3 8" stroke="#fd97a8" stroke-width="5"/>',
    nose,
  ),
  bird: illustration(
    `<path d="M27 47v10h-6m16-10v10h-6M7 22l13 2-5 9Z" fill="#ffbd48"/><path d="M15 34C11 14 31 3 43 16Q49 28 59 26L52 37Q47 55 27 50Q14 46 15 34Z" fill="#68beee"/><path d="M28 31q12 3 20-1-9 18-20 7Z" fill="#467bd3"/>${eyes(24, 22, 0)}`,
  ),
  pig: face(
    '#ffa7b1',
    '<path d="M19 28 4 15Q4 4 26 13L22 20M45 28 60 15Q60 4 38 13L42 20" fill="#fa7b95"/>',
    '<ellipse cx="32" cy="44" rx="12" ry="8" fill="#f6798e"/><path d="M27 43v2m10-2v2" stroke-width="4"/>',
    30,
  ),
  bear: face(
    '#c3895a',
    '<circle cx="14" cy="17" r="10" fill="#ac703f"/><circle cx="50" cy="17" r="10" fill="#ac703f"/>',
    nose,
  ),
  elephant: illustration(
    `<g fill="#9eb9d7"><ellipse cx="13" cy="30" rx="11" ry="18"/><ellipse cx="51" cy="30" rx="11" ry="18"/><path d="M26 45C5 40 9 7 32 7C55 7 59 40 38 45Q36 54 46 48Q52 49 47 55Q26 66 26 45Z"/></g>${eyes(23, 28, 18)}<path d="M29 39h6m-6 5h6" stroke="#708aae"/>`,
  ),
  frog: illustration(
    `<path d="M9 30C2 11 21 4 29 17H35C45 4 61 11 55 30C79 65-14 65 9 30Z" fill="#81ce63"/><circle cx="19" cy="22" r="9" fill="white"/><circle cx="45" cy="22" r="9" fill="white"/>${eyes(19, 22, 26)}<path d="M19 37Q32 51 45 37" fill="#fff4b1"/>`,
  ),
  fish: GAME_PICTURES.fish,
  crab: GAME_PICTURES.crab,
  octopus: GAME_PICTURES.octopus,
  whale: GAME_PICTURES.whale,
  turtle: GAME_PICTURES.turtle,
  starfish: GAME_PICTURES.starfish,
} satisfies Record<PictureKey, Picture>;

export const pictureSvg = (key: PictureKey): string => toPictureSvg(PICTURES[key]);
export const pictureUrl = (key: PictureKey): string => toPictureUrl(PICTURES[key]);
