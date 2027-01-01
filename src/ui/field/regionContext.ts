import { contourPath, gridOutlines, mapContext, mapGradient, paintCoast } from './mapContours';
import { areaAt, type RegionGrid } from './worldMapModel';

export type RegionTint = 'current' | 'visited' | 'cleared' | 'unknown';
const COLORS = {
  current: ['#fff2a3', '#ffc15d'],
  visited: ['#b3e787', '#55b589'],
  cleared: ['#d4f08b', '#8acc67'],
  unknown: ['#607799', '#324664'],
} as const;

/** Share the same coastline on the national, regional and HUD maps. */
export function drawAtlas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  resolution: number,
  cellAt: (x: number, y: number) => number,
  tint: (area: number) => RegionTint,
) {
  const ctx = mapContext(canvas, width, height, resolution);
  const coast = paintCoast(ctx, width, height, cellAt);
  if (!coast) return ctx;
  ctx.save();
  ctx.clip(coast);
  for (const [area, rings] of gridOutlines(width, height, cellAt)) {
    const path = contourPath(rings);
    const tone = tint(area);
    const [light, shade] = COLORS[tone];
    ctx.fillStyle = mapGradient(ctx, height, light, shade);
    ctx.fill(path);
    ctx.lineWidth = 0.46;
    ctx.strokeStyle = tone === 'unknown' ? '#9eb8cf' : '#396a61';
    ctx.stroke(path);
  }
  ctx.restore();
  return ctx;
}

/** The current prefecture is the backing for the higher resolution terrain layer. */
export function drawRegionContext(
  canvas: HTMLCanvasElement,
  region: RegionGrid & { here: number },
  cell: number,
): void {
  drawAtlas(
    canvas,
    region.width,
    region.height,
    Math.min(8, Math.max(4, cell)),
    (x, y) => areaAt(region, x, y),
    (area) => (area === region.here ? 'visited' : 'unknown'),
  );
}
