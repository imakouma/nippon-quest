/** 制作資料を検査するためのグリッド。ゲーム本体では使用しない。 */
export type Grid = (string | null)[][];

export const makeGrid = (w: number, h: number): Grid =>
  Array.from({ length: h }, () => Array<string | null>(w).fill(null));

export function put(g: Grid, x: number, y: number, col: string): void {
  const row = g[y];
  if (row && x >= 0 && x < row.length) row[x] = col;
}

/** 塗ったマスの外側（上下左右）を輪郭色で 1 ドット囲む */
export function outline(g: Grid, ink: string): void {
  const h = g.length;
  const w = g[0]!.length;
  const filled = g.map((r) => r.map((c) => c !== null));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (filled[y]![x]) continue;
      const n = filled[y - 1]?.[x] || filled[y + 1]?.[x] || filled[y]![x - 1] || filled[y]![x + 1];
      if (n) g[y]![x] = ink;
    }
}

export function toCanvas(g: Grid, settings?: CanvasRenderingContext2DSettings): HTMLCanvasElement {
  const h = g.length;
  const w = g[0]?.length ?? 0;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', settings)!;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const col = g[y]![x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  return c;
}
