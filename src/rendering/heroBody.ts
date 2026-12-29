import { makeGrid, type Grid } from './grid';

/** 首元を 0、靴の上端を 1 とした位置。服と装備は重ねてから同じ輪郭に合わせる。 */
function bodyWidth(type: number, t: number): number {
  const shoulder = Math.max(0, 1 - Math.abs(t - 0.2) * 5);
  const hem = Math.max(0, 1 - Math.abs(t - 0.55) * 3);
  if (type === 2) return 1 - 0.14 * shoulder + 0.22 * hem;
  const taper = Math.min(1, t * 5, (1 - t) * 4);
  return 1 - (type === 1 ? 0.23 : 0.17) * taper;
}

/** 24×32 の仮ドット絵。頭はそのまま移動し、靴より下の接地位置は固定する。 */
export function fitHeroGrid(grid: Grid, type: number): void {
  for (let y = 19; y < 29; y++) {
    const row = grid[y]!;
    const center = row.length / 2;
    const scale = bodyWidth(type, (y - 19) / 10);
    grid[y] = row.map((_, x) => row[Math.floor(center + (x + 0.5 - center) / scale)] ?? null);
  }
  if (type === 3) {
    // 腕を振る 21～24 行は残し、胸元とすねを 1 ドットずつ短くする。
    grid.splice(27, 1);
    grid.splice(20, 1);
    grid.unshift(...makeGrid(grid[0]!.length, 2));
  }
}

export const heroHeadOffset = (type?: number) => (type === 3 ? 8 : 0);

/** 96×128 の原画は首・靴の位置が仮絵と異なる。隣のコマへはみ出さない幅で転写。 */
export function drawHeroBody(
  ctx: Pick<CanvasRenderingContext2D, 'drawImage'>,
  frame: HTMLCanvasElement,
  x: number,
  y: number,
  type: number,
): void {
  const { width, height } = frame;
  const neck = 85;
  const boots = 116;
  const offset = heroHeadOffset(type);
  ctx.drawImage(frame, 0, 0, width, neck, x, y + offset, width, neck);
  for (let dy = neck + offset; dy < boots; dy++) {
    const t = (dy - neck - offset + 0.5) / (boots - neck - offset);
    const sy = neck + Math.floor(t * (boots - neck));
    const scale = bodyWidth(type, t);
    const source = Math.min(width, 2 * Math.round(width / (2 * scale)));
    const target = Math.min(width, 2 * Math.round((width * scale) / 2));
    ctx.drawImage(frame, (width - source) / 2, sy, source, 1, x + (width - target) / 2, y + dy, target, 1);
  }
  ctx.drawImage(frame, 0, boots, width, height - boots, x, y + boots, width, height - boots);
}
