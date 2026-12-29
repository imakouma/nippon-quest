/**
 * バトルの仮ドット絵（本番の PNG が assets/ に揃うまでのプレースホルダ）。色は NQ-48 だけ。
 * - モンスター：id をシードに、属性ごとの形・色で左右対称のドット絵を自動生成（同じ id なら毎回同じ絵）
 *   大きさは docs/06：通常 32 / 中ボス 40 / 県ボス 48 / 地方ボス 56（×4 表示）
 * - エフェクト：斬撃・パーティクル・足もとのかげ
 * 本番画像を Phaser に同じキー（mon.<id> など）で読み込めば、そちらが優先される（Battle.ts 参照）。
 */
import type { Element } from '../../core/content/schemas';
import { createRng, type Rng } from '../../core/rng';
import { makeGrid, outline, put, putSym, sheetCanvas, toCanvas, type Grid } from '../grid';
import { NQ } from '../palette';

export const OUTLINE = NQ.ink;

export interface Palette {
  base: string;
  light: string;
  dark: string;
  accent: string;
}

export const ELEMENT_PALETTE: Record<Element, Palette> = {
  hino: { base: NQ.vermilion, light: NQ.apricot, dark: NQ.brick, accent: NQ.gold },
  mizu: { base: NQ.azure, light: NQ.sky, dark: NQ.blue, accent: NQ.ice },
  mori: { base: NQ.leaf, light: NQ.lime, dark: NQ.green, accent: NQ.sprout },
  tsuchi: { base: NQ.tan, light: NQ.sand, dark: NQ.brown, accent: NQ.beige },
  denki: { base: NQ.yellow, light: NQ.cream, dark: NQ.ochre, accent: NQ.white },
  esper: { base: NQ.violet, light: NQ.lavender, dark: NQ.indigo, accent: NQ.gold },
  kaze: { base: NQ.aqua, light: NQ.mint, dark: NQ.teal, accent: NQ.white },
  hikari: { base: NQ.yellow, light: NQ.cream, dark: NQ.ochre, accent: NQ.white },
  yami: { base: NQ.violet, light: NQ.lavender, dark: NQ.indigo, accent: NQ.gold },
  none: { base: NQ.silver, light: NQ.cloud, dark: NQ.slate, accent: NQ.white },
};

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

type Shape = 'round' | 'tall' | 'block' | 'bird';
const SHAPE: Record<Element, Shape> = {
  hino: 'tall',
  yami: 'tall',
  mizu: 'round',
  mori: 'round',
  hikari: 'round',
  none: 'round',
  tsuchi: 'block',
  denki: 'tall',
  esper: 'round',
  kaze: 'bird',
};

export interface MonsterArtOptions {
  element: Element;
  /** 1 辺のドット数（MONSTER_SIZE） */
  size: number;
  boss?: boolean;
  /** 後ろ姿。顔を描かない */
  back?: boolean;
}

export function monsterArt(id: string, o: MonsterArtOptions): HTMLCanvasElement {
  const rng = createRng(`sprite:${id}`);
  const S = o.size;
  const pal = ELEMENT_PALETTE[o.element];
  const shape = SHAPE[o.element];
  const g = makeGrid(S, S);
  const cx = (S - 1) / 2;

  let rx = S * (0.29 + rng.next() * 0.07);
  let ry = S * (0.25 + rng.next() * 0.07);
  if (shape === 'tall') {
    rx *= 0.82;
    ry *= 1.2;
  }
  if (shape === 'bird') rx *= 0.85;
  const top = o.boss ? 9 : 7;
  const cy = Math.max(top + ry, S - 4 - ry);

  const inBody = (x: number, y: number): boolean => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    if (shape === 'block') {
      const ax = Math.abs(x - cx);
      const ay = Math.abs(y - cy);
      const corner = ax > rx - 2 && ay > ry - 2;
      return ax <= rx && ay <= ry && !corner;
    }
    return dx * dx + dy * dy <= 1;
  };

  // からだ（陰影は左上が明るく、右下が暗い）
  const hasBelly = rng.chance(0.6);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!inBody(x, y)) continue;
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const shade = dx * 0.35 + dy * 0.85;
      let col = shade < -0.55 ? pal.light : shade > 0.5 ? pal.dark : pal.base;
      const bx = (x - cx) / (rx * 0.55);
      const by = (y - (cy + ry * 0.35)) / (ry * 0.5);
      if (hasBelly && !o.back && bx * bx + by * by <= 1) col = shade > 0.7 ? pal.base : pal.accent;
      put(g, x, y, col);
    }

  // あし
  const footX = Math.round(cx - rx * 0.5);
  const footY = Math.round(cy + ry) - 1;
  for (let fx = 0; fx < 3; fx++)
    for (let fy = 0; fy < 3; fy++) putSym(g, footX + fx - 1, footY + fy, fy === 2 ? pal.dark : pal.base);

  // でっぱり（耳・角）
  const bumps = rng.int(0, 2);
  for (let b = 0; b < bumps; b++) {
    const ang = -Math.PI / 2 - (0.4 + rng.next() * 0.8);
    const bx = cx + Math.cos(ang) * rx * 0.9;
    const by = cy + Math.sin(ang) * ry * 0.9;
    const r = 1.2 + rng.next() * 1.3;
    for (let y = Math.floor(by - r); y <= by + r; y++)
      for (let x = Math.floor(bx - r); x <= bx + r; x++)
        if ((x - bx) ** 2 + (y - by) ** 2 <= r * r) putSym(g, x, y, pal.base);
  }

  // もよう（左右対称の水玉）
  if (!o.back || rng.chance(0.5)) {
    const spots = rng.int(0, 3);
    for (let s = 0; s < spots; s++) {
      const sx = Math.round(cx - rng.next() * rx * 0.8);
      const sy = Math.round(cy - ry * 0.2 + (rng.next() - 0.5) * ry);
      if (inBody(sx, sy) && inBody(sx + 1, sy)) {
        putSym(g, sx, sy, pal.dark);
        if (rng.chance(0.5)) putSym(g, sx, sy + 1, pal.dark);
      }
    }
  }

  drawFeature(g, o.element, pal, cx, cy, rx, ry, rng);

  if (!o.back) drawFace(g, o.element, cx, cy, rx, ry, S, rng);
  if (o.boss) drawCrown(g, cx, Math.round(cy - ry) - 1);

  outline(g, OUTLINE);
  return toCanvas(g);
}

function drawFeature(
  g: Grid,
  el: Element,
  pal: Palette,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rng: Rng,
) {
  const topY = Math.round(cy - ry);
  const mid = Math.floor(cx);
  switch (el) {
    case 'hino': {
      // あたまの炎
      const flames = [
        [0, 5],
        [-3, 3],
        [3, 3],
      ] as const;
      for (const [off, h] of flames)
        for (let i = 0; i < h; i++) {
          const col = i < 1 ? NQ.cream : i < 3 ? pal.accent : pal.light;
          put(g, mid + off, topY - i, col);
          put(g, mid + off + 1, topY - i, col);
          if (i < h - 2) put(g, mid + off - (off <= 0 ? 1 : -2), topY - i, pal.light);
        }
      break;
    }
    case 'mizu':
      // ひれ
      for (let i = 0; i < 4; i++)
        for (let w = -Math.max(0, 2 - i); w <= Math.max(0, 2 - i); w++)
          put(g, mid + w + (w >= 0 ? 1 : 0), topY - i, pal.light);
      for (let y = Math.round(cy - 1); y < cy + 3; y++) putSym(g, Math.round(cx - rx) - 1, y, pal.light);
      break;
    case 'mori':
      // ヘタと葉っぱ
      for (let i = 1; i <= 3; i++) put(g, mid + 1, topY - i, NQ.brown);
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 2; y++)
          put(g, mid + 2 + x, topY - 2 - y + (x === 3 ? 1 : 0), x === 0 ? NQ.green : NQ.lime);
      break;
    case 'kaze':
      // つばさ
      for (let i = 0; i < 6; i++)
        for (let j = 0; j <= Math.floor(i / 2); j++)
          putSym(g, Math.round(cx - rx) - i, Math.round(cy) - 2 + j + i, i % 2 ? pal.light : pal.accent);
      break;
    case 'hikari':
      // わっか
      for (let x = -3; x <= 4; x++) {
        put(g, mid + x, topY - 4, pal.accent);
        if (x === -3 || x === 4) put(g, mid + x, topY - 3, pal.accent);
      }
      break;
    case 'yami':
      // とがった耳
      for (let i = 0; i < 5; i++)
        for (let w = 0; w <= Math.floor((4 - i) / 2); w++)
          putSym(g, Math.round(cx - rx * 0.55) + w, topY + 2 - i, pal.dark);
      break;
    case 'tsuchi':
      // ひび模様
      for (let i = 0; i < 4; i++)
        putSym(g, Math.round(cx - rx * 0.6) + (i % 2), Math.round(cy + 1) + i, pal.dark);
      if (rng.chance(0.5)) for (let x = -2; x <= 3; x++) put(g, mid + x, Math.round(cy + ry * 0.6), pal.dark);
      break;
    case 'none':
      break;
  }
}

function drawFace(g: Grid, el: Element, cx: number, cy: number, rx: number, ry: number, S: number, rng: Rng) {
  const big = S >= 40;
  const ew = big ? 3 : 2;
  const eh = big ? 4 : 3;
  const ey = Math.round(cy - ry * 0.25) - 1;
  const gap = Math.max(2, Math.round(rx * (0.34 + rng.next() * 0.12)));
  const ex = Math.round(cx - gap - ew / 2);
  const white = el === 'yami' ? NQ.gold : NQ.white;
  const square = el === 'tsuchi';
  for (let x = 0; x < ew; x++)
    for (let y = 0; y < eh; y++) {
      if (!square && big && (x === 0 || x === ew - 1) && (y === 0 || y === eh - 1)) continue;
      putSym(g, ex + x, ey + y, white);
    }
  // ひとみ（内側・下寄せ）
  for (let y = 1; y < eh; y++) putSym(g, ex + ew - 1, ey + y, OUTLINE);
  if (big) putSym(g, ex + ew - 2, ey + eh - 1, OUTLINE);
  // ほっぺ
  putSym(g, ex - 1, ey + eh, NQ.blush);
  // くち
  const my = ey + eh + 1;
  const mid = Math.floor(cx);
  const style = rng.int(0, 2);
  if (style === 0) {
    put(g, mid - 1, my, OUTLINE);
    put(g, mid + 2, my, OUTLINE);
    put(g, mid, my + 1, OUTLINE);
    put(g, mid + 1, my + 1, OUTLINE);
  } else if (style === 1) {
    put(g, mid, my, OUTLINE);
    put(g, mid + 1, my, OUTLINE);
    put(g, mid, my + 1, NQ.berry);
    put(g, mid + 1, my + 1, NQ.berry);
  } else {
    for (let x = -1; x <= 2; x++) put(g, mid + x, my, OUTLINE);
    put(g, mid - 1, my + 1, NQ.white);
    put(g, mid + 2, my + 1, NQ.white);
  }
}

function drawCrown(g: Grid, cx: number, baseY: number) {
  const mid = Math.floor(cx);
  for (let x = -4; x <= 5; x++) {
    put(g, mid + x, baseY, NQ.ochre);
    put(g, mid + x, baseY - 1, NQ.gold);
  }
  for (const sx of [-4, 0, 1, 5]) {
    put(g, mid + sx, baseY - 2, NQ.gold);
    put(g, mid + sx, baseY - 3, NQ.gold);
  }
  put(g, mid - 1, baseY - 2, NQ.gold);
  put(g, mid + 2, baseY - 2, NQ.gold);
  put(g, mid, baseY - 1, NQ.red);
  put(g, mid + 1, baseY - 1, NQ.red);
}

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
