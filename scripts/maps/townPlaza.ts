import type { TownTheme } from '../data/towns.js';
import { placeMoriokaTorii, type TownStreetMap } from './townStreets.js';

type PlazaTiles = Record<
  | 'castleBase'
  | 'castleRoof'
  | 'castleWall'
  | 'clock'
  | 'dino'
  | 'float'
  | 'fountain'
  | 'lighthouseBase'
  | 'lighthouseMid'
  | 'lighthouseTop'
  | 'onsen'
  | 'pagoda'
  | 'redWall'
  | 'roofKawara'
  | 'roofRyukyu'
  | 'shrineWall'
  | 'steam'
  | 'stoneLantern'
  | 'torii'
  | 'tower',
  number
>;

/** 北の通りは10行目まで。名所の全タイルが広場の内側に収まるように配置する。 */
export function placeTownPlaza(
  room: TownStreetMap & { solid(x: number, y: number, tile: number): void },
  theme: TownTheme,
  morioka: boolean,
  T: PlazaTiles,
  big: (x: number, y: number, width: number, height: number, first: number) => void,
) {
  const fill = (x0: number, y0: number, w: number, h: number, tile: number) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) room.put(x, y, tile);
  };
  // 都市は駅前を南北の3列が通るので、名所を広場の東側に寄せる。
  const centre = theme.style === 'city' ? 30 : 25;
  switch (theme.plaza) {
    case 'castle':
    case 'redCastle': {
      const red = theme.plaza === 'redCastle';
      const roofTile = red ? T.roofRyukyu : T.castleRoof;
      const x = centre;
      const y = 11;
      fill(x, y, 2, 1, roofTile);
      fill(x - 1, y + 1, 4, 1, roofTile);
      fill(x - 1, y + 2, 4, 1, red ? T.redWall : T.castleWall);
      fill(x - 2, y + 3, 6, 1, roofTile);
      fill(x - 2, y + 4, 6, 1, red ? T.redWall : T.castleBase);
      break;
    }
    case 'pagoda':
      big(centre, 11, 2, 5, T.pagoda);
      room.put(23, 14, T.stoneLantern);
      room.put(28, 14, T.stoneLantern);
      break;
    case 'shrine': {
      const y = 11;
      fill(centre - 1, y, 4, 2, T.roofKawara);
      fill(centre - 1, y + 2, 4, 1, T.shrineWall);
      if (morioka) placeMoriokaTorii(room);
      else big(centre, y + 3, 2, 2, T.torii);
      break;
    }
    case 'onsen':
      for (let y = 12; y <= 14; y++) for (let x = 24; x <= 27; x++) room.solid(x, y, T.onsen);
      for (const [x, y] of [
        [24, 12],
        [27, 13],
        [25, 14],
      ] as const)
        room.put(x, y, T.steam);
      room.put(23, 12, T.stoneLantern);
      room.put(28, 12, T.stoneLantern);
      break;
    case 'lighthouse':
      [T.lighthouseTop, T.lighthouseMid, T.lighthouseBase].forEach((tile, k) =>
        room.put(centre, 12 + k, tile),
      );
      break;
    case 'tower':
      big(centre, 11, 2, 5, T.tower);
      break;
    case 'clock':
      big(centre, 12, 2, 3, T.clock);
      break;
    case 'float':
      big(centre, 13, 2, 2, T.float);
      break;
    case 'dino':
      big(25, 13, 2, 2, T.dino);
      break;
    default:
      big(25, 13, 2, 2, T.fountain);
  }
}
