import { MORIOKA_TORII_FIRST_TILE } from '../../src/shared/moriokaToriiTiles.js';

export interface TownStreetMap {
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

export function placeTownStreetDecor(room: TownStreetMap, lamp: number, fruit: number, prefId: string): void {
  // 果樹は店舗の正面を空けて南の道端へ。畑の間の街灯も通りから外す。
  const trees = prefId === 'yamagata' ? [11, 23, 36, 38, 47] : prefId === 'fukushima' ? [11, 19, 36] : [];
  for (const x of trees) room.put(x, 22, fruit);
  // 青森の(24,34)は物語イベントの位置。
  const southLamp = prefId === 'akita' || prefId === 'aomori' ? 33 : 34;
  for (const y of [22, 27, southLamp]) {
    room.put(24, y, lamp);
    room.put(28, y, lamp);
  }
  for (const x of [8, 16, 35, 43]) room.put(x, 22, lamp);
}

/** 住人の保存キーを保ち、南の2人は通りと出入口から離れた空き地へ。 */
export function townVillagers(
  npcs: readonly { id: string; role: string }[],
  prefId: string,
  castle: boolean,
) {
  const talk = npcs.filter((npc) => npc.role === 'talk');
  const guide = `npc-${prefId}-haru`;
  const south = ['aomori', 'iwate', 'akita', 'yamagata', 'fukushima'].includes(prefId);
  const names = south
    ? ['npc_talk_1', 'npc_talk_2', talk[1]?.id ?? 'npc_talk_3', guide]
    : [guide, 'npc_talk_2', 'npc_talk_3', 'npc_talk_4'];
  const positions: [number, number][] = [
    [23, castle ? 16 : 15],
    [29, 15],
    [18, 26],
    [32, 26],
  ];
  return positions.map((at, i) => ({ name: names[i]!, at }));
}

/** 店員の立つ18行目を避け、旧地図の屋根・舗装の抽選順を維持したまま3列にする。 */
export function widenStoneStreets(
  room: TownStreetMap,
  width: number,
  height: number,
  paving: () => number,
): void {
  const openLane = (x: number, y: number) => {
    room.decor[room.i(x, y)] = 0;
    room.ground(x, y, paving());
  };
  for (const y of [10, 20, 21, 32, 38]) {
    for (let x = 2; x < width - 2; x++) openLane(x, y);
  }
  for (let y = 18; y < height; y++) openLane(27, y);
}
