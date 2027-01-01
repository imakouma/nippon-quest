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

export function townStreetLayout(prefId: string) {
  const morioka = prefId === 'iwate';
  const yamagata = prefId === 'yamagata';
  const akitaOrYamagata = prefId === 'akita' || yamagata;
  return { morioka, yamagata, akitaOrYamagata, wideStreets: morioka || akitaOrYamagata };
}

export function placeTownStreetDecor(
  room: TownStreetMap,
  lamp: number,
  fruit: number,
  { wideStreets, akitaOrYamagata, yamagata }: ReturnType<typeof townStreetLayout>,
): void {
  // 山形の道にあった果樹5本は南の道端へ。くだもの屋の正面は空けて左手へ移す。
  if (yamagata) for (const x of [11, 23, 36, 38, 47]) room.put(x, 22, fruit);
  const eastVerge = wideStreets ? 28 : 27;
  const southVerge = akitaOrYamagata ? 22 : wideStreets ? 21 : 20;
  // 山形の果樹園は33・35行にあるので、街灯はその間に置く。
  for (const y of [akitaOrYamagata ? 22 : 21, 27, yamagata ? 34 : 33]) {
    room.put(24, y, lamp);
    room.put(eastVerge, y, lamp);
  }
  for (const x of [8, 16, 35, 43]) room.put(x, southVerge, lamp);
}

export function townVillagers(npcs: readonly { id: string; role: string }[], akitaOrYamagata: boolean) {
  const talk = npcs.filter((npc) => npc.role === 'talk');
  // 秋田と山形の案内役は4人目。以前と同じ名前のまま、南の2人を道から外れた空き地へ。
  const names = akitaOrYamagata ? [undefined, undefined, undefined, talk[0]] : talk;
  const positions: [number, number][] = [
    [23, 15],
    [29, 15],
    akitaOrYamagata ? [18, 26] : [14, 31],
    akitaOrYamagata ? [32, 26] : [38, 37],
  ];
  return positions.map((at, i) => ({ name: names[i]?.id ?? `npc_talk_${i + 1}`, at }));
}

/** 玄関と町の入口は維持し、秋田と山形の店主が立つ18行目は通行幅に含めない。 */
export function widenStoneStreets(
  room: TownStreetMap,
  width: number,
  height: number,
  southOfShops: boolean,
  paving: () => number,
): void {
  const openLane = (x: number, y: number) => {
    room.decor[room.i(x, y)] = 0;
    room.ground(x, y, paving());
  };
  for (const y of southOfShops ? [10, 20, 21, 32, 38] : [10, 20, 32, 38]) {
    for (let x = 2; x < width - 2; x++) openLane(x, y);
  }
  for (let y = 18; y < height; y++) openLane(27, y);
}
