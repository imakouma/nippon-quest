import type { PictureKey } from './pictureKeys';

/** 64角の絵をカードと算数図版で共有。同じSVG内に何個並べてもIDや影が競合しない。 */
export type Picture = string;
export const illustration = (shapes: string): Picture =>
  `<g stroke="#283350" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${shapes}</g>`;

export const eyes = (x: number, y: number, gap: number) =>
  (gap ? [x, x + gap] : [x])
    .map(
      (cx) =>
        `<ellipse cx="${cx}" cy="${y}" rx="3" ry="3.8" fill="#253149" stroke="none"/><circle cx="${cx - 0.7}" cy="${y - 1.5}" r="1.1" fill="white" stroke="none"/>`,
    )
    .join('');

export const leaf =
  '<path d="M32 16Q33 3 50 4 47 17 32 16Z" fill="#57ba65"/><path d="M32 15 42 9" stroke="#2d7859"/>';
export const shine = '<path d="M15 31Q16 25 22 24" fill="none" stroke="#fff" opacity=".8" stroke-width="4"/>';

const crabSide = `<path d="M14 30Q7 27 8 21Q0 17 6 7L11 14 17 8Q22 17 14 22L20 29M14 38Q6 38 4 44M15 43Q7 45 8 51M19 48Q13 51 15 56" fill="#ff7951"/><circle cx="24" cy="21" r="6" fill="#fff"/> `;
const flippers = '<path d="M19 26C2 12 1 40 9 37L19 32M19 44Q4 58 18 58L26 49" fill="#8cd863"/>';

export const GAME_PICTURES = {
  apple: illustration(`<path d="M32 21Q34 11 27 5" fill="none" stroke="#805034" stroke-width="4"/>${leaf}
 <path d="M32 19C8 6-1 34 14 53Q20 63 32 58Q45 64 52 52C67 26 52 8 32 19Z" fill="#ed4749"/>
 <path d="M49 20Q59 31 45 47Q37 56 15 49Q20 61 32 56Q44 62 51 50Q62 28 49 20" fill="#bf2b48" stroke="none"/>${shine}`),
  dog: illustration(`<path d="M10 28Q11 6 32 9Q54 6 54 28V39Q52 55 32 55T10 39Z" fill="#f5b667"/>
 <path d="M22 12C9 1 1 21 4 35Q7 44 16 32ZM42 12C55 1 63 21 60 35Q57 44 48 32Z" fill="#9f5c38"/>
 <path d="M25 44v9a7 7 0 0 0 14 0v-9" fill="#fa8b92"/>
 <path d="M32 34C16 29 13 55 32 48C51 55 48 29 32 34" fill="#ffedcf"/>
 <path d="M27 36Q32 33 37 36Q32 46 27 36" fill="#263453"/>${eyes(23, 26, 18)}`),
  fish: illustration(`<path d="M23 20Q31 6 42 12L38 25M23 44Q33 56 41 51L38 41" fill="#fba739"/>
 <path d="M43 32Q50 22 60 19Q56 32 60 45Q50 42 43 32" fill="#448adb"/>
 <path d="M4 32Q19 4 48 32Q19 60 4 32Z" fill="#4fbfec"/>
 <path d="M9 35Q24 42 44 33Q24 51 9 35" stroke="none" fill="#e0f5fa"/>
 <path d="M24 22q6 9 0 18M33 23l-2 6 4 5" fill="none" stroke="#247bb9"/>
 <path d="m30 33 9 1-5 6Z" fill="#ffb54e"/>${eyes(15, 29, 0)}`),
  crab: illustration(`${crabSide}<g transform="translate(64) scale(-1 1)">${crabSide}</g>
 <path d="M12 36C12 21 52 21 52 36S12 57 12 36Z" fill="#f55b4b"/>
 <path d="M18 40Q32 47 46 40Q32 55 18 40" fill="#ffab76" stroke="none"/>
 <path d="M28 35q4 5 8 0" fill="none"/>${eyes(24, 21, 16)}`),
  octopus:
    illustration(`<path d="M15 35C2 22 14 5 32 5S62 21 49 35Q48 44 57 41C65 39 61 56 47 51Q43 60 35 54Q31 60 24 53Q15 59 12 51C0 53 1 37 8 41Q16 46 15 35" fill="#f86889"/>
 <path d="M12 51q4-1 5-6m7 8 1-6m10 7-1-7m13 4-4-6" fill="none"/>
 <path d="M18 19q2-6 9-7" stroke="#ffc2cc" fill="none" stroke-width="4"/>
 <ellipse cx="32" cy="34" rx="5" ry="4" fill="#ab335e" stroke="#ffaab5" stroke-width="3"/>${eyes(22, 26, 20)}`),
  whale:
    illustration(`<path d="M24 19Q22 8 14 9M24 19Q26 5 33 7" stroke="#5ec7f3" fill="none" stroke-width="4"/>
 <path d="M6 42Q0 19 22 19C39 19 38 40 50 29Q43 26 43 18Q49 17 53 24Q56 17 62 18Q62 26 56 29C55 60 13 61 6 42Z" fill="#4189db"/>
 <path d="M7 40Q29 54 49 39C39 56 10 57 7 40Z" fill="#bceeff" stroke="none"/>
 <path d="M25 38Q40 49 39 41L35 35" fill="#226abb"/>
 <path d="M10 36Q13 41 18 38" fill="none"/>${eyes(18, 31, 0)}`),
  turtle: illustration(`${flippers}<g transform="translate(64) scale(-1 1)">${flippers}</g>
 <rect x="21" y="4" width="22" height="22" rx="11" fill="#afe56e"/>${eyes(27, 13, 10)}
 <ellipse cx="32" cy="37" rx="19" ry="21" fill="#a5db69"/>
 <ellipse cx="32" cy="37" rx="15" ry="17" fill="#45aa67" stroke="#287559"/>
 <path d="m32 28 8 5v9l-8 5-8-5v-9Z" fill="#66c574"/>
 <path d="M32 20v8m0 19v7M24 33l-5-4m21 4 5-4m-21 13-5 4m21-4 5 4" stroke="#285d50"/>`),
  starfish:
    illustration(`<path d="M27 12Q32 -4 37 12L42 24 55 25Q68 26 54 36L45 42 49 55Q52 65 40 57L32 51 21 58Q10 65 15 52L18 42 7 33Q-2 25 11 25L22 24Z" fill="#ffaa45"/>
 <path d="M16 56 32 43 47 55 41 40 56 29 39 33 32 13 26 33 10 29 23 40Z" fill="#f47d35" stroke="none"/>
 <path d="M32 17v6M15 29l6 2m28-2-6 2M21 50l4-5m18 5-4-5" stroke="#ffe9ae" stroke-width="4"/>
 <circle cx="32" cy="36" r="5" fill="#ffd67a" stroke="none"/>`),
} satisfies Partial<Record<PictureKey, Picture>>;

export function gamePicture(key: PictureKey): Picture | undefined {
  const pictures: Partial<Record<PictureKey, Picture>> = GAME_PICTURES;
  return pictures[key];
}

export const toPictureSvg = (picture: Picture) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${picture}</svg>`;
export const toPictureUrl = (picture: Picture) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toPictureSvg(picture))}`;
