/** 戦闘の演出と位置合わせ。キャラクターの姿は3Dモデルで表示する。 */
import type { Element } from '../../core/content/schemas';
import { makeGrid, put, sheetCanvas, toCanvas, type Grid } from '../grid';
import { NQ } from '../palette';

/** 属性の代表色（エフェクト・パーティクルの色付け用） */
export const ELEMENT_FX: Record<Element, number> = {
  hino: 0xff9e5e,
  mizu: 0x80c6ff,
  mori: 0x8fe36f,
  tsuchi: 0xe2b27a,
  denki: 0xffdf62,
  esper: 0xd38cf2,
  kaze: 0xa4f0e2,
  hikari: 0xfff3a3,
  yami: 0xa28be6,
  none: 0xffffff,
};

/** モンスターのキャンバスの大きさ（ドット） */
export const MONSTER_SIZE = { normal: 32, midBoss: 40, boss: 48, islandBoss: 56 } as const;

/** field は くさはら。forest〜farm は フィールドの 地面（src/core/world/ground.ts）ごとの 背景 */
export type BackdropKind = 'field' | 'dungeon' | 'boss' | 'forest' | 'mountain' | 'beach' | 'shore' | 'farm';
export const BACKDROP_SCALE = 4;

/** 足もとのかげ（w ドット幅のだ円。4 倍で表示） */
export function shadowArt(w: number): HTMLCanvasElement {
  const g = makeGrid(w, 4);
  for (let y = 0; y < 4; y++) {
    const inset = y === 0 || y === 3 ? Math.round(w * 0.18) : 0;
    for (let x = inset; x < w - inset; x++) put(g, x, y, NQ.ink);
  }
  return toCanvas(g);
}

/** 斬撃（白。Phaser 側で属性の色を付ける）。32×32 × 3 コマ */
export function slashSheet(): HTMLCanvasElement {
  const frames: Grid[] = [];
  const arcs: [number, number, number][] = [
    [-70, -30, 2],
    [-95, 15, 3],
    [-95, 15, 1],
  ];
  for (const [a0, a1, thick] of arcs) {
    const g = makeGrid(32, 32);
    for (let a = a0; a <= a1; a += 1.5) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < thick; k++) {
        const rr = 22 - k;
        put(g, Math.round(6 + Math.cos(rad) * rr), Math.round(26 + Math.sin(rad) * rr), NQ.white);
      }
    }
    frames.push(g);
  }
  return sheetCanvas(frames, arcs.length);
}

/** パーティクル用の小さな形（白。Phaser 側で色を付ける） */
export function particleArt(kind: 'px' | 'star' | 'heart'): HTMLCanvasElement {
  const shapes: Record<typeof kind, string[]> = {
    px: ['##', '##'],
    star: ['..#..', '.###.', '#####', '.###.', '..#..'],
    heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  };
  const rows = shapes[kind];
  const g = makeGrid(rows[0]!.length, rows.length);
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && put(g, x, y, NQ.white)));
  return toCanvas(g);
}
