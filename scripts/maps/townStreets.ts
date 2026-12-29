import { MORIOKA_TORII_FIRST_TILE } from '../../src/shared/moriokaToriiTiles.js';

interface TownStreetMap {
  decor: number[];
  i(x: number, y: number): number;
  ground(x: number, y: number, tile: number): void;
  put(x: number, y: number, tile: number): void;
}

/** 横木の下を通れるように、両端の柱の足元だけに当たり判定を置く。 */
export function placeMoriokaTorii(room: TownStreetMap): void {
  for (let dx = 0; dx < 5; dx++) room.decor[room.i(24 + dx, 14)] = MORIOKA_TORII_FIRST_TILE + dx;
  room.put(24, 15, MORIOKA_TORII_FIRST_TILE + 5);
  room.put(28, 15, MORIOKA_TORII_FIRST_TILE + 9);
}

export function placeTownStreetLamps(room: TownStreetMap, lamp: number, morioka: boolean): void {
  const eastVerge = morioka ? 28 : 27;
  const southVerge = morioka ? 21 : 20;
  for (const y of [21, 27, 33]) {
    room.put(24, y, lamp);
    room.put(eastVerge, y, lamp);
  }
  for (const x of [8, 16, 35, 43]) room.put(x, southVerge, lamp);
}

/** 道路の南側・東側に1列を足し、既存の玄関と町の入口の座標を保つ。 */
export function widenMoriokaStreets(
  room: TownStreetMap,
  width: number,
  height: number,
  paving: () => number,
): void {
  const openLane = (x: number, y: number) => {
    room.decor[room.i(x, y)] = 0;
    room.ground(x, y, paving());
  };
  for (const y of [10, 20, 32, 38]) {
    for (let x = 2; x < width - 2; x++) openLane(x, y);
  }
  for (let y = 18; y < height; y++) openLane(27, y);
}
