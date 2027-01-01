/** 旧画像の輪郭と配色のデータ検査用。ゲーム画面は itemIllustration で描く。 */
import { makeGrid, outline, put, type Grid } from './grid';
import { NQ, shadeOf } from './palette';

export const ITEM_ICON_SIZE = 16;
const S = ITEM_ICON_SIZE;

/** a = おもな色、b = 2 番目の色、c = アクセント */
export interface Pal {
  a: string;
  b: string;
  c: string;
}
type Draw = (g: Grid, p: Pal) => void;

const sh = (c: string): string => shadeOf(c);

// ───────────────────────── かく道具 ─────────────────────────

/** 外周 1px は輪郭のために空けておく */
function dot(g: Grid, x: number, y: number, col: string): void {
  const X = Math.round(x);
  const Y = Math.round(y);
  if (X >= 1 && Y >= 1 && X <= S - 2 && Y <= S - 2) put(g, X, Y, col);
}

/** だ円（shade があれば右下を かげに）。clip で一部だけ */
function oval(
  g: Grid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string,
  shade?: string,
  clip?: (x: number, y: number) => boolean,
): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1 || (clip && !clip(x, y))) continue;
      dot(g, x, y, shade && dx * 0.6 + dy * 0.8 > 0.45 ? shade : col);
    }
}

function box(g: Grid, x0: number, y0: number, x1: number, y1: number, col: string): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) dot(g, x, y, col);
}

/** 線（w = 2 なら右どなりも） */
function seg(g: Grid, x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    dot(g, x, y, col);
    if (w > 1) dot(g, x + 1, y, col);
  }
}

/** 太い線（まるい先）。長いやさい・つつ・ぼう */
function thick(
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  col: string,
  shade?: string,
): void {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    oval(g, x0 + (x1 - x0) * t + 0.5, y0 + (y1 - y0) * t + 0.5, r, r, col, shade);
  }
}

/** 中の模様：条件に合うマス（すでに色があるマスだけ）を col に */
function pattern(g: Grid, col: string, on: (x: number, y: number) => boolean): void {
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) if (g[y]![x] && on(x, y)) put(g, x, y, col);
}

function plate(g: Grid): void {
  oval(g, 8, 12, 6.6, 2.6, NQ.cloud, NQ.silver);
}

function bowl(g: Grid, col: string): void {
  for (let y = 8; y <= 13; y++) {
    const hw = 6.2 - (y - 8) * 0.6;
    for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++)
      dot(g, x, y, x > 8 && y > 9 ? sh(col) : col);
  }
  box(g, 6, 14, 9, 14, sh(col));
}

// ───────────────────────── かたち ─────────────────────────

const T = {
  // くだもの・やさい
  fruit: (g, p) => {
    oval(g, 8, 9, 5.6, 5.2, p.a, sh(p.a));
    seg(g, 8, 3, 8, 4.5, NQ.brown);
    for (const [x, y] of [
      [9, 3],
      [10, 3],
      [10, 2],
      [11, 2],
    ] as const)
      dot(g, x, y, p.c);
    dot(g, 5, 7, NQ.white);
    dot(g, 6, 6, NQ.white);
  },
  peach: (g, p) => {
    oval(g, 8, 9, 5.6, 5.2, p.a, sh(p.a));
    seg(g, 8, 4.5, 7, 9, sh(p.a));
    oval(g, 10.5, 10.5, 2, 2, p.b);
    dot(g, 9, 3, p.c);
    dot(g, 10, 3, p.c);
    dot(g, 5, 7, NQ.white);
  },
  citrus: (g, p) => {
    oval(g, 8, 9, 5.8, 5.2, p.a, sh(p.a));
    pattern(g, sh(p.a), (x, y) => (x * 3 + y * 5) % 11 === 0);
    dot(g, 8, 4, NQ.forest);
    dot(g, 9, 3, p.c);
    dot(g, 10, 3, p.c);
    dot(g, 5, 7, NQ.cream);
    dot(g, 6, 6, NQ.cream);
  },
  pine: (g, p) => {
    oval(g, 8, 10, 4.6, 4.6, p.a, sh(p.a));
    pattern(g, sh(p.a), (x, y) => (x + y) % 3 === 0 || (x - y + 30) % 3 === 0);
    seg(g, 8, 5, 8, 1, NQ.leaf);
    seg(g, 7, 5, 5, 2, NQ.green);
    seg(g, 9, 5, 11, 2, NQ.green);
  },
  grape: (g, p) => {
    for (const [x, y] of [
      [6, 5],
      [10, 5],
      [8, 7.5],
      [5, 8.5],
      [11, 8.5],
      [8, 10.5],
      [6, 12],
      [10, 12],
      [8, 13.5],
    ] as const)
      oval(g, x, y, 1.8, 1.8, p.a, sh(p.a));
    seg(g, 8, 1, 8, 3.5, NQ.brown);
    dot(g, 9, 2, p.c);
    dot(g, 10, 2, p.c);
  },
  cherry: (g, p) => {
    oval(g, 5.5, 11, 2.5, 2.5, p.a, sh(p.a));
    oval(g, 10.5, 11, 2.5, 2.5, p.a, sh(p.a));
    seg(g, 5, 8.5, 8, 3, NQ.green);
    seg(g, 10, 8.5, 8, 3, NQ.green);
    dot(g, 9, 2, NQ.leaf);
    dot(g, 10, 2, NQ.leaf);
    dot(g, 5, 10, NQ.white);
    dot(g, 10, 10, NQ.white);
  },
  strawberry: (g, p) => {
    for (let y = 5; y <= 13; y++) {
      const hw = 5.2 - (y - 5) * 0.6;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, x > 8 ? sh(p.a) : p.a);
    }
    pattern(g, NQ.cream, (x, y) => y > 5 && (x * 2 + y * 3) % 5 === 0);
    box(g, 5, 4, 10, 4, NQ.leaf);
    dot(g, 7, 3, NQ.green);
    dot(g, 9, 3, NQ.green);
    seg(g, 8, 1, 8, 3, NQ.green);
  },
  melon: (g, p) => {
    oval(g, 8, 9, 6.2, 5.8, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => y > 3 && (x % 3 === 0 || y % 3 === 0));
    seg(g, 8, 2, 8, 3.5, NQ.brown);
  },
  watermelon: (g, p) => {
    oval(g, 8, 9, 6.2, 5.8, p.a, sh(p.a));
    pattern(g, p.b, (x) => x % 3 === 1);
    seg(g, 8, 2, 8, 3.5, NQ.brown);
  },
  olive: (g, p) => {
    seg(g, 2, 4, 13, 4, NQ.brown);
    oval(g, 6, 9.5, 2.2, 3, p.a, sh(p.a));
    oval(g, 10.5, 9, 2.2, 3, p.a, sh(p.a));
    seg(g, 6, 5, 6, 6.5, NQ.brown);
    seg(g, 10, 5, 10, 6, NQ.brown);
    oval(g, 3.5, 6, 1.6, 1, NQ.forest);
    oval(g, 13, 6, 1.6, 1, NQ.forest);
  },
  root: (g, p) => {
    thick(g, 4.5, 5, 11.5, 12.5, 1.9, p.a, sh(p.a));
    seg(g, 4, 5, 2, 1, NQ.leaf, 2);
    seg(g, 4, 5, 6, 1, NQ.green, 2);
    seg(g, 12, 13, 13.5, 14, p.a);
  },
  tuber: (g, p) => {
    oval(g, 8, 8.5, 6.3, 3.6, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => (x * 5 + y * 3) % 13 === 0);
    seg(g, 13.5, 8.5, 14, 10, NQ.brown);
  },
  lotus: (g, p) => {
    oval(g, 8, 8.5, 6, 5.4, p.a, sh(p.a));
    for (const [x, y] of [
      [8, 8.5],
      [5, 8],
      [11, 8],
      [6.5, 11],
      [9.5, 11],
      [6.5, 6],
      [9.5, 6],
    ] as const)
      oval(g, x, y, 1.1, 1.1, p.b);
  },
  potato: (g, p) => {
    oval(g, 8, 9, 6, 4.6, p.a, sh(p.a));
    for (const [x, y] of [
      [5, 8],
      [9, 10],
      [11, 7],
      [7, 11],
    ] as const)
      dot(g, x, y, p.b);
  },
  onion: (g, p) => {
    oval(g, 8, 10, 5.2, 4.4, p.a, sh(p.a));
    box(g, 7, 5, 9, 5, p.a);
    dot(g, 8, 4, p.a);
    seg(g, 8, 1, 8, 3, NQ.leaf);
    pattern(g, p.b, (x, y) => y > 6 && (x === 6 || x === 10));
    dot(g, 7, 14, NQ.tan);
    dot(g, 9, 14, NQ.tan);
  },
  leafy: (g, p) => {
    oval(g, 8, 9, 6.2, 5.6, p.a, sh(p.a));
    seg(g, 8, 14, 8, 5, p.b);
    seg(g, 8, 11, 4, 7, p.b);
    seg(g, 8, 11, 12, 7, p.b);
  },
  negi: (g, p) => {
    thick(g, 3.5, 13, 7.5, 7.5, 1.5, p.a, sh(p.a));
    thick(g, 7.5, 7.5, 11.5, 2, 1.5, p.b, sh(p.b));
  },
  longveg: (g, p) => {
    thick(g, 5, 4.5, 11, 12.5, 2, p.a, sh(p.a));
    oval(g, 5, 4, 2.2, 1.6, p.b);
    seg(g, 4, 3, 3, 1, NQ.green);
  },
  strips: (g, p) => {
    for (const k of [4, 8, 12])
      for (let y = 3; y <= 13; y++) {
        const x = k + Math.round(Math.sin(y * 0.9 + k) * 0.8);
        dot(g, x, y, p.a);
        dot(g, x + 1, y, sh(p.a));
      }
  },
  cluster: (g, p) => {
    for (const [x, y] of [
      [5, 9],
      [10.5, 9],
      [7.8, 12],
      [7.8, 6],
    ] as const) {
      oval(g, x, y, 2, 2.4, p.a, sh(p.a));
      dot(g, x - 0.5, y - 2.6, p.b);
    }
  },
  mushroom: (g, p) => {
    oval(g, 8, 7.5, 6.3, 4, p.a, sh(p.a), (_x, y) => y <= 7);
    box(g, 3, 8, 12, 8, sh(p.b));
    box(g, 7, 9, 9, 13, p.b);
    for (const [x, y] of [
      [6, 5],
      [10, 6],
      [8, 4],
    ] as const)
      dot(g, x, y, NQ.cream);
  },
  wasabi: (g, p) => {
    thick(g, 7.5, 12.5, 7.5, 7, 1.8, p.a, sh(p.a));
    oval(g, 4.5, 4.5, 2.6, 1.8, NQ.green, NQ.forest);
    oval(g, 11.5, 4.5, 2.6, 1.8, NQ.green, NQ.forest);
    seg(g, 7, 6, 5, 5, NQ.forest);
    seg(g, 8, 6, 10, 5, NQ.forest);
  },
  herb: (g, p) => {
    oval(g, 5.5, 7, 2.4, 4, p.a, sh(p.a));
    oval(g, 10.5, 7, 2.4, 4, p.a, sh(p.a));
    oval(g, 8, 5, 2, 3.2, p.b);
    seg(g, 8, 14, 8, 6, NQ.forest);
  },
  // 海のもの
  fish: (g, p) => {
    oval(g, 7, 8.5, 5.6, 3.1, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => y >= 10 && x >= 3 && x <= 10);
    for (let x = 12; x <= 14; x++) {
      const h = (x - 11) * 1.3;
      for (let y = Math.round(8.5 - h); y <= Math.round(8.5 + h - 1); y++) dot(g, x, y, p.a);
    }
    dot(g, 7, 5, p.a);
    dot(g, 4, 7, NQ.ink);
  },
  eel: (g, p) => {
    for (let x = 1; x <= 14; x++) {
      const y = 8 + Math.round(Math.sin(x * 0.7) * 2);
      dot(g, x, y, p.a);
      dot(g, x, y + 1, sh(p.a));
    }
    dot(g, 2, 7, NQ.ink);
  },
  fugu: (g, p) => {
    oval(g, 7.5, 9, 5.5, 4.8, p.a, sh(p.a));
    pattern(g, p.b, (_x, y) => y >= 11);
    pattern(g, sh(p.a), (x, y) => y < 9 && (x + y) % 4 === 0);
    box(g, 13, 8, 14, 10, p.a);
    dot(g, 5, 8, NQ.ink);
  },
  smallfish: (g, p) => {
    for (const [x, y] of [
      [5, 5],
      [10, 6],
      [6, 10],
      [11, 11],
    ] as const) {
      oval(g, x, y, 2.2, 1, p.a, sh(p.a));
      dot(g, x - 1.6, y - 0.4, NQ.ink);
    }
  },
  crab: (g, p) => {
    oval(g, 8, 9.5, 5, 3, p.a, sh(p.a));
    oval(g, 3.5, 5.5, 1.8, 1.6, p.a);
    oval(g, 12.5, 5.5, 1.8, 1.6, p.a);
    seg(g, 4, 7, 5, 8, p.a);
    seg(g, 12, 7, 11, 8, p.a);
    for (const [x0, y0, x1, y1] of [
      [4, 10, 2, 12],
      [5, 11, 3, 13],
      [12, 10, 14, 12],
      [11, 11, 13, 13],
    ] as const)
      seg(g, x0, y0, x1, y1, p.a);
    dot(g, 7, 7, NQ.ink);
    dot(g, 9, 7, NQ.ink);
  },
  shrimp: (g, p) => {
    for (const [x, y] of [
      [4, 4.5],
      [6.2, 3.8],
      [8.6, 4],
      [10.6, 5.2],
      [11.6, 7.6],
      [11, 10],
      [9, 11.4],
    ] as const)
      oval(g, x, y, 1.9, 1.9, p.a, sh(p.a));
    dot(g, 7, 12, p.b);
    dot(g, 6, 13, p.b);
    dot(g, 8, 13, p.b);
    seg(g, 3, 4, 1, 1, p.b);
    dot(g, 4, 4, NQ.ink);
  },
  shell: (g, p) => {
    for (let y = 3; y <= 13; y++)
      for (let x = 1; x <= 14; x++) {
        const dx = x + 0.5 - 8;
        const dy = y + 0.5 - 13.5;
        if (Math.hypot(dx, dy) > 10 || Math.abs(dx) > (13.5 - y) * 0.75 + 1.5) continue;
        dot(g, x, y, Math.floor(Math.atan2(dx, -dy) * 4) % 2 ? sh(p.a) : p.a);
      }
    box(g, 6, 12, 9, 13, p.b);
  },
  octopus: (g, p) => {
    oval(g, 8, 6.5, 4.6, 4.2, p.a, sh(p.a));
    for (const [x0, y0, x1, y1] of [
      [5, 9, 3, 13],
      [7, 10, 6, 14],
      [9, 10, 10, 14],
      [11, 9, 13, 13],
    ] as const)
      seg(g, x0, y0, x1, y1, p.a, 2);
    dot(g, 6, 6, NQ.ink);
    dot(g, 10, 6, NQ.ink);
  },
  squid: (g, p) => {
    for (let y = 2; y <= 8; y++) {
      const hw = (y - 1) * 0.55;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, x > 8 ? sh(p.a) : p.a);
    }
    oval(g, 8, 9.5, 3, 2.2, p.a);
    for (const [x0, x1] of [
      [6, 5],
      [8, 8],
      [10, 11],
    ] as const)
      seg(g, x0, 11, x1, 14, p.a);
    dot(g, 7, 9, NQ.ink);
    dot(g, 9, 9, NQ.ink);
  },
  seaweed: (g, p) => {
    for (const k of [4, 8, 11])
      for (let y = 3; y <= 14; y++) {
        const x = k + Math.round(Math.sin(y * 0.9 + k));
        dot(g, x, y, p.a);
        dot(g, x + 1, y, sh(p.a));
      }
  },
  nori: (g, p) => {
    box(g, 3, 3, 12, 12, p.a);
    pattern(g, p.c, (x, y) => (x * 7 + y * 3) % 9 === 0);
    box(g, 3, 8, 12, 9, p.b);
  },
  // 料理
  noodle: (g, p) => {
    bowl(g, p.b);
    box(g, 3, 7, 12, 7, p.c);
    for (let x = 3; x <= 12; x++) {
      dot(g, x, 6 + (x % 2), p.a);
      if (x % 3 === 0) dot(g, x, 7, p.a);
    }
    seg(g, 9, 2, 13, 6, NQ.tan);
    seg(g, 11, 1, 14, 4, NQ.tan);
  },
  riceBowl: (g, p) => {
    bowl(g, p.b);
    oval(g, 8, 8, 5.2, 3, NQ.white, undefined, (_x, y) => y <= 8);
    for (const [x, y] of [
      [6, 6],
      [9, 7],
      [10, 6],
      [7, 7],
    ] as const)
      dot(g, x, y, NQ.cloud);
  },
  soupBowl: (g, p) => {
    bowl(g, p.b);
    box(g, 3, 7, 12, 7, p.c);
    for (const [x, y] of [
      [5, 6],
      [8, 6],
      [11, 7],
      [6, 7],
    ] as const)
      dot(g, x, y, p.a);
  },
  sushi: (g, p) => {
    oval(g, 8, 10.5, 5.5, 2.4, NQ.white, NQ.cloud);
    oval(g, 8, 8.5, 5.8, 2.1, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => y >= 7 && y <= 9 && x % 3 === 0 && y < 10);
  },
  steak: (g, p) => {
    oval(g, 8, 9, 6, 4.6, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => (x * 3 + y * 5) % 7 === 0);
    oval(g, 12, 10, 1.6, 2, p.c);
  },
  drumstick: (g, p) => {
    oval(g, 7, 7, 4.6, 4.2, p.a, sh(p.a));
    seg(g, 10, 10, 12.5, 12.5, p.b, 2);
    oval(g, 13, 13.5, 1.4, 1.2, p.b);
    oval(g, 12.5, 12.5, 1.2, 1.4, p.b);
  },
  tongue: (g, p) => {
    oval(g, 5, 9, 3.2, 2.2, p.a, sh(p.a));
    oval(g, 8.5, 7.5, 3.2, 2.2, p.a, sh(p.a));
    oval(g, 11, 10.5, 3, 2, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => (x + y * 2) % 5 === 0);
  },
  gyoza: (g, p) => {
    plate(g);
    for (const [x, y] of [
      [5, 9.5],
      [8.5, 8.5],
      [11.5, 9.8],
    ] as const) {
      oval(g, x, y, 2.6, 1.8, p.a, sh(p.a));
      dot(g, x, y - 1.2, p.b);
    }
  },
  plateDisc: (g, p) => {
    plate(g);
    oval(g, 8, 9, 5.5, 3.2, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => y <= 9 && (x + y) % 3 === 0);
    pattern(g, p.c, (x, y) => y === 8 && x % 2 === 0);
  },
  plateBalls: (g, p) => {
    plate(g);
    for (const [x, y] of [
      [5, 9.5],
      [8, 8.5],
      [11, 9.5],
      [8, 11],
    ] as const) {
      oval(g, x, y, 1.9, 1.9, p.a, sh(p.a));
      dot(g, x, y - 1, p.b);
    }
    dot(g, 7, 7, p.c);
    dot(g, 10, 8, p.c);
  },
  skewer: (g, p) => {
    seg(g, 2, 14, 13, 3, NQ.tan);
    for (const [x, y] of [
      [5.5, 10.5],
      [8, 8],
      [10.5, 5.5],
    ] as const) {
      oval(g, x, y, 2.4, 2.4, p.a, sh(p.a));
      dot(g, x - 0.8, y - 1, p.b);
    }
  },
  tanpo: (g, p) => {
    seg(g, 1, 14, 14, 1, NQ.tan);
    thick(g, 4.2, 11.8, 10.8, 5.2, 2, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => (x * 3 + y) % 5 === 0 && x > 3 && x < 12);
  },
  castella: (g, p) => {
    box(g, 2, 7, 13, 12, p.a);
    box(g, 2, 11, 13, 12, sh(p.a));
    box(g, 2, 5, 13, 6, p.b);
    box(g, 2, 13, 13, 13, NQ.paper);
  },
  cracker: (g, p) => {
    oval(g, 8, 8.5, 6, 6, p.a, sh(p.a));
    pattern(g, sh(p.a), (x, y) => (x * 5 + y * 7) % 9 === 0);
    box(g, 3, 7, 13, 9, p.b);
  },
  mochi: (g, p) => {
    plate(g);
    oval(g, 5.5, 9, 2.6, 2.2, p.a, sh(p.a));
    oval(g, 10.5, 9, 2.6, 2.2, p.a, sh(p.a));
    oval(g, 8, 6.5, 2.6, 2.2, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => y < 11 && (x + y) % 4 === 0);
  },
  block: (g, p) => {
    box(g, 3, 6, 12, 12, p.a);
    box(g, 3, 6, 12, 6, p.b);
    box(g, 12, 7, 12, 12, sh(p.a));
    pattern(g, p.c, (x, y) => y > 6 && (x * 3 + y * 5) % 8 === 0);
  },
  kamaboko: (g, p) => {
    box(g, 2, 12, 13, 13, NQ.tan);
    oval(g, 8, 12, 5.8, 5.2, p.a, undefined, (_x, y) => y <= 11);
    oval(g, 8, 12, 4.2, 3.6, NQ.white, undefined, (_x, y) => y <= 11);
  },
  milk: (g, p) => {
    box(g, 5, 5, 10, 13, NQ.white);
    box(g, 10, 5, 10, 13, NQ.cloud);
    box(g, 6, 3, 9, 4, NQ.white);
    box(g, 6, 2, 9, 2, p.a);
    box(g, 5, 8, 10, 10, p.a);
  },
  pod: (g, p) => {
    thick(g, 3, 11, 12, 5, 2, p.a, sh(p.a));
    for (const [x, y] of [
      [5, 9.5],
      [8, 7.8],
      [11, 6],
    ] as const)
      oval(g, x + 0.5, y + 0.5, 1.2, 1.2, p.b);
    seg(g, 12, 5, 14, 3, NQ.green);
  },
  beans: (g, p) => {
    plate(g);
    for (const [x, y] of [
      [5, 10],
      [7, 10],
      [9, 10],
      [11, 10],
      [6, 8.5],
      [8, 8.5],
      [10, 8.5],
      [7, 7],
      [9, 7],
    ] as const) {
      oval(g, x + 0.5, y + 0.5, 1.2, 1.2, p.a);
    }
    dot(g, 7, 7, p.b);
    dot(g, 9, 9, p.b);
  },
  peanut: (g, p) => {
    oval(g, 6, 6.5, 2.8, 3.2, p.a, sh(p.a));
    oval(g, 10, 10, 2.8, 3.2, p.a, sh(p.a));
    pattern(g, sh(p.a), (x, y) => (x + y) % 3 === 0);
  },
  knowledgeTalisman: (g, p) => {
    box(g, 5, 3, 10, 13, p.a);
    box(g, 6, 2, 9, 2, p.a);
    box(g, 6, 4, 8, 4, p.b);
    dot(g, 7, 5, p.b);
    box(g, 7, 11, 9, 11, p.b);
    dot(g, 9, 12, p.b);
  },
  bottle: (g, p) => {
    box(g, 5, 6, 10, 13, p.a);
    box(g, 10, 6, 10, 13, sh(p.a));
    box(g, 6, 4, 9, 5, p.a);
    box(g, 7, 2, 8, 3, p.c);
    box(g, 5, 9, 10, 11, p.b);
  },
  drinkCan: (g, p) => {
    box(g, 4, 4, 11, 12, p.a);
    box(g, 10, 4, 11, 12, sh(p.a));
    box(g, 5, 3, 10, 4, p.b);
    box(g, 5, 12, 10, 13, p.b);
    seg(g, 8, 6, 7, 9, p.c);
    seg(g, 7, 9, 9, 8, p.c);
    seg(g, 9, 8, 8, 11, p.c);
  },
  elixirFlask: (g, p) => {
    oval(g, 8, 10, 5, 4, p.a, sh(p.a));
    box(g, 6, 4, 9, 7, p.a);
    box(g, 5, 2, 10, 3, p.b);
    seg(g, 5, 8, 5, 10, p.c);
    dot(g, 8, 9, p.b);
    box(g, 7, 10, 9, 10, p.b);
    dot(g, 8, 11, p.b);
  },
  jar: (g, p) => {
    oval(g, 8, 10, 5.2, 4, p.a, sh(p.a));
    box(g, 4, 5, 11, 6, p.b);
    dot(g, 8, 4, p.b);
    box(g, 5, 9, 10, 10, p.c);
  },
  salt: (g, p) => {
    oval(g, 8, 12, 6, 2, p.a, sh(p.a));
    oval(g, 8, 11, 4.5, 3.4, NQ.white, NQ.cloud, (_x, y) => y <= 11);
  },
  tea: (g, p) => {
    for (let y = 6; y <= 13; y++) {
      const hw = 4.2 - (y - 6) * 0.15;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, x > 9 ? sh(p.b) : p.b);
    }
    box(g, 5, 6, 10, 6, p.a);
    for (const [x, y] of [
      [6, 4],
      [7, 3],
      [6, 2],
      [9, 4],
      [10, 3],
      [9, 2],
    ] as const)
      dot(g, x, y, NQ.cloud);
  },
  // 工芸品
  pot: (g, p) => {
    box(g, 5, 2, 10, 2, p.a);
    box(g, 6, 3, 9, 4, p.a);
    oval(g, 8, 9.5, 5.4, 4.8, p.a, sh(p.a));
    box(g, 6, 14, 9, 14, sh(p.a));
    pattern(g, p.b, (_x, y) => y === 8 || y === 9);
    pattern(g, p.c, (x, y) => y === 11 && x % 2 === 0);
  },
  paper: (g, p) => {
    box(g, 3, 4, 12, 11, p.a);
    pattern(g, p.b, (x, y) => (x * 5 + y * 3) % 7 === 0);
    box(g, 2, 3, 2, 12, NQ.beige);
    box(g, 13, 3, 13, 12, NQ.beige);
    box(g, 10, 9, 11, 10, p.c);
  },
  lacquer: (g, p) => {
    box(g, 2, 6, 13, 12, p.a);
    box(g, 2, 5, 13, 6, sh(p.a));
    box(g, 2, 8, 13, 8, p.b);
    pattern(g, p.c, (x, y) => y > 8 && (x * 3 + y * 2) % 5 === 0);
  },
  glass: (g, p) => {
    for (let y = 4; y <= 13; y++) {
      const hw = 3.9 - (y - 4) * 0.12;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, p.a);
    }
    pattern(g, p.b, (x, y) => y > 5 && ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0));
    box(g, 4, 4, 11, 4, NQ.ice);
  },
  cloth: (g, p) => {
    box(g, 2, 5, 13, 12, p.a);
    box(g, 2, 8, 13, 8, sh(p.a));
    pattern(g, p.b, (x, y) => y !== 8 && (x * 2 + y * 3) % 5 === 0);
    box(g, 2, 12, 13, 12, p.c);
  },
  stripes: (g, p) => {
    box(g, 2, 5, 13, 12, p.a);
    pattern(g, p.b, (x) => x % 3 === 0);
    box(g, 2, 8, 13, 8, sh(p.a));
  },
  kettle: (g, p) => {
    oval(g, 8, 10, 5.2, 4.2, p.a, sh(p.a));
    pattern(g, sh(p.a), (x, y) => y > 8 && (x + y) % 2 === 0);
    box(g, 6, 5, 9, 6, p.a);
    dot(g, 8, 4, p.a);
    for (const [x, y] of [
      [4, 5],
      [5, 4],
      [6, 3],
      [7, 3],
      [8, 2],
      [9, 3],
      [10, 3],
      [11, 4],
      [12, 5],
    ] as const)
      dot(g, x, y, p.b);
    seg(g, 12, 9, 14, 7, p.a);
  },
  scissors: (g, p) => {
    seg(g, 4, 2, 10, 10, NQ.silver, 2);
    seg(g, 11, 2, 6, 10, NQ.cloud, 2);
    oval(g, 5, 12, 2, 1.8, p.a);
    oval(g, 11, 12, 2, 1.8, p.a);
    dot(g, 8, 7, NQ.slate);
  },
  goldleaf: (g) => {
    box(g, 3, 3, 10, 10, NQ.gold);
    box(g, 6, 6, 13, 13, NQ.yellow);
    box(g, 6, 6, 10, 10, NQ.ochre);
  },
  kokeshi: (g, p) => {
    oval(g, 8, 5, 3.2, 3, NQ.beige);
    oval(g, 8, 4, 3.2, 2, NQ.bark, undefined, (_x, y) => y <= 4);
    dot(g, 7, 6, NQ.ink);
    dot(g, 9, 6, NQ.ink);
    box(g, 6, 8, 10, 14, p.a);
    pattern(g, p.b, (x, y) => y > 8 && (x + y) % 3 === 0);
  },
  hina: (g, p) => {
    oval(g, 8, 5, 2.8, 2.6, NQ.beige);
    oval(g, 8, 4, 2.8, 1.8, NQ.bark, undefined, (_x, y) => y <= 4);
    dot(g, 8, 2, NQ.gold);
    for (let y = 8; y <= 14; y++) {
      const hw = 2 + (y - 8) * 0.6;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, p.a);
    }
    box(g, 7, 8, 8, 9, p.b);
    pattern(g, p.c, (x, y) => y > 10 && (x + y) % 4 === 0);
  },
  daruma: (g, p) => {
    oval(g, 8, 8.5, 5.6, 6, p.a, sh(p.a));
    oval(g, 8, 7, 3, 2.3, NQ.white);
    dot(g, 7, 7, NQ.ink);
    dot(g, 9, 7, NQ.ink);
    box(g, 7, 11, 9, 12, p.b);
  },
  cow: (g, p) => {
    oval(g, 9.5, 9, 4.6, 3, p.a, sh(p.a));
    oval(g, 4, 7.5, 2.4, 2.2, p.a);
    seg(g, 7, 11, 7, 13, NQ.bark);
    seg(g, 11, 11, 11, 13, NQ.bark);
    dot(g, 9, 8, p.b);
    dot(g, 11, 9, p.b);
    dot(g, 3, 5, NQ.cream);
    dot(g, 5, 5, NQ.cream);
    dot(g, 3, 7, NQ.ink);
  },
  bear: (g, p) => {
    oval(g, 9, 10, 4.6, 3.2, p.a, sh(p.a));
    oval(g, 4.5, 7.5, 2.8, 2.5, p.a);
    dot(g, 3, 5, p.a);
    dot(g, 6, 5, p.a);
    seg(g, 7, 12, 7, 13, sh(p.a));
    seg(g, 11, 12, 11, 13, sh(p.a));
    seg(g, 1, 9, 3, 9, p.b, 2);
    dot(g, 4, 7, NQ.ink);
  },
  fan: (g, p) => {
    oval(g, 8, 6, 5.2, 4.8, p.a, sh(p.a));
    seg(g, 8, 10, 4, 3, p.b);
    seg(g, 8, 10, 8, 2, p.b);
    seg(g, 8, 10, 12, 3, p.b);
    seg(g, 8, 10, 8, 14, NQ.tan);
  },
  brush: (g, p) => {
    thick(g, 5, 10, 11.5, 2.5, 0.9, p.a);
    pattern(g, sh(p.a), (x, y) => (x + y) % 4 === 0);
    oval(g, 3.5, 12.5, 1.8, 1.8, p.b);
    dot(g, 2, 14, p.b);
  },
  inkstick: (g, p) => {
    box(g, 6, 2, 9, 13, p.a);
    dot(g, 7, 5, p.b);
    dot(g, 8, 7, p.b);
    dot(g, 7, 9, p.b);
  },
  inkstone: (g, p) => {
    box(g, 3, 3, 12, 13, p.a);
    box(g, 5, 5, 10, 7, p.b);
    pattern(g, sh(p.a), (x, y) => y > 8 && (x * 3 + y) % 5 === 0);
  },
  abacus: (g) => {
    box(g, 2, 4, 13, 12, NQ.brown);
    box(g, 3, 5, 12, 11, NQ.beige);
    box(g, 3, 7, 12, 7, NQ.brown);
    for (let x = 4; x <= 11; x += 2) {
      dot(g, x, 6, NQ.bark);
      dot(g, x, 9, NQ.bark);
      dot(g, x, 10, NQ.bark);
    }
  },
  koma: (g) => {
    for (let y = 3; y <= 13; y++) {
      const hw = y < 6 ? (y - 2) * 1.3 : 4.2;
      for (let x = Math.round(8 - hw); x <= Math.round(7 + hw); x++) dot(g, x, y, x > 9 ? NQ.tan : NQ.sand);
    }
    for (const [x, y] of [
      [7, 7],
      [8, 7],
      [8, 8],
      [7, 9],
      [8, 10],
    ] as const)
      dot(g, x, y, NQ.ink);
  },
  whisk: (g, p) => {
    box(g, 7, 9, 8, 14, p.a);
    for (const x of [4, 6, 8, 10, 12]) seg(g, 7.5, 9, x, 2, p.b);
    box(g, 6, 9, 9, 9, NQ.brown);
  },
  charcoal: (g, p) => {
    thick(g, 3, 10, 11, 5, 1.5, p.a, sh(p.a));
    thick(g, 4, 13, 12, 9, 1.5, p.a, sh(p.a));
    dot(g, 6, 7, p.b);
    dot(g, 9, 11, p.b);
  },
  incense: (g, p) => {
    for (const x of [6, 7, 8, 9, 10]) seg(g, x, 5, x, 13, p.a);
    box(g, 6, 9, 10, 9, p.b);
    for (const [x, y] of [
      [7, 3],
      [8, 2],
      [9, 3],
      [8, 1],
    ] as const)
      dot(g, x, y, NQ.cloud);
  },
  pearl: (g, p) => {
    oval(g, 8, 11.5, 6, 3, p.a, sh(p.a), (_x, y) => y >= 10);
    oval(g, 8, 8, 3.2, 3.2, NQ.white, NQ.cloud);
    dot(g, 7, 7, p.b);
  },
  glasses: (g, p) => {
    for (const cx of [4.5, 11.5])
      for (let y = 4; y <= 12; y++)
        for (let x = 1; x <= 14; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 8.5) / 3;
          if (d <= 1) dot(g, x, y, d > 0.6 ? p.a : p.b);
        }
    seg(g, 7, 7, 9, 7, p.a);
  },
  stone: (g, p) => {
    oval(g, 8, 9.5, 5.8, 4.4, p.a, sh(p.a));
    pattern(g, p.b, (x, y) => (x * 7 + y * 5) % 11 === 0);
  },
  bow: (g, p) => {
    for (let y = 2; y <= 14; y++) dot(g, 5 + Math.round(Math.sin(((y - 2) / 12) * Math.PI) * 4), y, p.a);
    seg(g, 5, 2, 5, 14, p.b);
    box(g, 8, 7, 9, 9, NQ.bark);
  },
  woodbox: (g, p) => {
    box(g, 2, 8, 13, 11, sh(p.a));
    oval(g, 8, 7.5, 6, 2.3, p.a);
    box(g, 2, 9, 13, 9, p.b);
  },
  mosaic: (g) => {
    box(g, 3, 4, 12, 12, NQ.tan);
    pattern(g, NQ.bark, (x, y) => (x + y) % 4 === 0);
    pattern(g, NQ.sand, (x, y) => (x - y + 40) % 4 === 0);
  },
  rush: (g, p) => {
    for (let x = 5; x <= 10; x++) seg(g, x, 2, x, 14, x % 2 ? p.a : sh(p.a));
    box(g, 4, 8, 11, 9, p.b);
  },
  carving: (g, p) => {
    box(g, 3, 3, 12, 13, p.a);
    oval(g, 8, 8, 3, 2.2, sh(p.a));
    seg(g, 5, 11, 11, 5, p.b);
  },
  lantern: (g, p) => {
    oval(g, 8, 8.5, 4.6, 5, p.a, sh(p.a));
    pattern(g, p.b, (_x, y) => y % 3 === 0);
    box(g, 6, 2, 9, 3, NQ.bark);
    box(g, 6, 14, 9, 14, NQ.bark);
    dot(g, 7, 7, NQ.cream);
  },
  // そざい・だいじな もの
  necklace: (g, p) => {
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (0.1 + (0.8 * k) / 8);
      oval(g, 8 + Math.cos(a) * 5.2, 5 + Math.sin(a) * 6, 1.1, 1.1, p.a);
    }
    oval(g, 8, 12, 1.8, 1.8, p.b);
    dot(g, 9, 13, p.b);
  },
  amulet: (g, p) => {
    box(g, 5, 5, 10, 13, p.a);
    box(g, 6, 4, 9, 4, p.a);
    box(g, 10, 6, 10, 13, sh(p.a));
    seg(g, 7, 1, 6, 4, p.b);
    seg(g, 8, 1, 9, 4, p.b);
    for (const y of [7, 9, 11]) dot(g, 7.5, y, p.b);
  },
  ore: (g, p) => {
    oval(g, 8, 9.5, 5.6, 4.2, p.a, sh(p.a));
    for (const [x, y] of [
      [6, 8],
      [9, 10],
      [10, 7],
    ] as const)
      dot(g, x, y, p.b);
  },
  log: (g, p) => {
    box(g, 2, 6, 11, 11, p.a);
    box(g, 2, 10, 11, 11, sh(p.a));
    oval(g, 12, 8.5, 2, 2.8, p.b);
    dot(g, 12, 8, sh(p.a));
  },
  shard: (g, p) => {
    for (let y = 3; y <= 13; y++) {
      const x0 = Math.round(5 + (y - 3) * 0.3);
      const x1 = Math.round(11 - (y - 3) * 0.45);
      for (let x = x0; x <= x1; x++) dot(g, x, y, x > (x0 + x1) / 2 ? sh(p.a) : p.a);
    }
    pattern(g, p.b, (x, y) => (x + y * 2) % 5 === 0);
  },
  fang: (g, p) => {
    for (let y = 2; y <= 13; y++) {
      const w = 3 - (y - 2) * 0.22;
      const cx = 7 + Math.sin((y - 2) * 0.25) * 2;
      for (let x = Math.round(cx - w); x <= Math.round(cx + w); x++) dot(g, x, y, x > cx ? sh(p.a) : p.a);
    }
  },
  feather: (g, p) => {
    // はね：ななめの 軸に 羽毛が ついた 1 まい（右下が かげ、先に 光）
    for (let i = 0; i <= 11; i++) {
      const x = 3.6 + i * 0.7;
      const y = 12.6 - i * 0.85;
      const w = Math.sin((i / 11) * Math.PI) * 3;
      for (let d = -w; d <= w; d += 0.6) dot(g, x + d * 0.55, y + d * 0.6, d > 0 ? sh(p.a) : p.a);
    }
    seg(g, 3.6, 12.8, 11.6, 3, p.b);
    for (const [x, y] of [
      [6, 10],
      [8, 7],
    ] as const)
      dot(g, x, y, p.c);
  },
  crate: (g, p) => {
    box(g, 3, 5, 12, 12, p.a);
    box(g, 3, 5, 12, 6, p.b);
    box(g, 7, 5, 8, 12, p.c);
  },
} satisfies Record<string, Draw>;

export type ItemShape = keyof typeof T;

export function renderItemGrid(shape: ItemShape, p: Pal): Grid {
  const g = makeGrid(S, S);
  T[shape](g, p);
  outline(g, NQ.ink);
  return g;
}
