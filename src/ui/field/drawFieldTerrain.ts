import { NQ } from '../../rendering/palette';
import { LOCKED_REGION_TILE } from '../../shared/regionVisibility';
import { areaMapTerrainColor } from './areaMapTerrain';
import { contourPath, gridOutlines, mapContext, mapGradient, paintCoast } from './mapContours';

/** Palette for broad shapes, with the highest light on the north side. */
const tones: Record<string, [string, string]> = {
  [NQ.leaf]: ['#b8e589', '#7bc485'],
  [NQ.forest]: ['#55aa79', '#287567'],
  [NQ.green]: ['#8dc965', '#50a368'],
  [NQ.lime]: ['#d4e781', '#adce59'],
  [NQ.tan]: ['#c3af80', '#89775f'],
  [NQ.beige]: ['#ffe6ac', '#f2c789'],
  [NQ.aqua]: ['#7bdfd4', '#46a9c4'],
  [NQ.sand]: ['#ffe0a1', NQ.sand],
  hidden: ['#596d8d', '#364964'],
};

/** Overlay a sparse, deterministic layer of relief on the larger terrain patches. */
function relief(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  colorAt: (x: number, y: number) => string | number,
) {
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1 + (y % 3); x < width - 1; x += 3) {
      const color = colorAt(x, y);
      if (color !== NQ.forest && color !== NQ.tan) continue;
      if (colorAt(x + 1, y) !== color || colorAt(x, y - 1) !== color) continue;
      const left = x + 0.5;
      const base = y + 0.9;
      if (color === NQ.forest) {
        ctx.fillStyle = '#195c57';
        ctx.beginPath();
        ctx.ellipse(left, base - 0.5, 0.68, 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#81c783';
        ctx.beginPath();
        ctx.arc(left - 0.12, base - 0.92, 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#806e60';
        ctx.beginPath();
        ctx.moveTo(left - 1, base);
        ctx.lineTo(left, base - 1.9);
        ctx.lineTo(left + 1.3, base);
        ctx.fill();
        ctx.fillStyle = '#fff1cd';
        ctx.beginPath();
        ctx.moveTo(left - 1, base);
        ctx.lineTo(left, base - 1.9);
        ctx.lineTo(left + 0.27, base - 1.45);
        ctx.fill();
      }
    }
  }
}

/** The minimap crops the same terrain as the zoomable prefecture map. */
export function drawFieldTerrain(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  resolution: number,
  tileAt: (x: number, y: number) => number,
  journal = false,
) {
  const ctx = mapContext(canvas, width, height, resolution);
  const coast = paintCoast(ctx, width, height, (x, y) => (tileAt(x, y) === 3 ? -1 : 0));
  if (!coast) return ctx;
  const colorAt = (x: number, y: number) => {
    const tile = tileAt(x, y);
    if (tile === 3) return -1;
    if (tile === LOCKED_REGION_TILE) return 'hidden';
    if (journal) return tile === 153 || tile === 154 ? '#4e87d7' : '#cfe3a0';
    return areaMapTerrainColor(tile);
  };
  ctx.save();
  ctx.clip(coast);
  const terrain = gridOutlines(width, height, colorAt);
  for (const [color, rings] of terrain) {
    if (typeof color !== 'string') continue;
    const path = contourPath(rings);
    const gradient = tones[color];
    ctx.fillStyle = gradient ? mapGradient(ctx, height, gradient[0], gradient[1]) : color;
    ctx.fill(path);
    if (!journal && (color === NQ.sand || color === 'hidden')) {
      ctx.lineWidth = color === 'hidden' ? 0.34 : 0.2;
      ctx.strokeStyle = color === 'hidden' ? '#94a5bb' : '#ae7843';
      ctx.stroke(path);
    }
  }
  if (!journal && resolution >= 4) relief(ctx, width, height, colorAt);
  ctx.restore();
  return ctx;
}
