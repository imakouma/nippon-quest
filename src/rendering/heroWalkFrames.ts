import { DIRS, walkFrame, type Dir } from './characters';

const COLUMNS = 3;
const BASE_FRAMES = DIRS.length * COLUMNS;
const STRIDE_WIDTHS = [0.72, 0.86] as const;
type Foot = 'a' | 'b';
type Stride = 0 | 1;

export const HERO_WALK_ROWS = Math.ceil((BASE_FRAMES + DIRS.length * 4) / COLUMNS);

function intermediateFrame(facing: Dir, foot: Foot, stride: Stride): number {
  return BASE_FRAMES + DIRS.indexOf(facing) * 4 + (foot === 'a' ? 0 : 2) + stride;
}

export function heroWalkFrame(facing: Dir, foot: Foot, progress: number): number {
  const extension = Math.min(progress, 1 - progress);
  if (extension >= 1 / 3) return walkFrame(facing, foot === 'a' ? 0 : 2);
  return intermediateFrame(facing, foot, extension >= 1 / 6 ? 1 : 0);
}

/** Rasterize two progressively wider poses from each equipped stride, leaving head and foot height aligned. */
export function drawHeroWalkFrames(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const hips = Math.round(height * 0.69);
  for (const facing of DIRS) {
    for (const foot of ['a', 'b'] as const) {
      const source = walkFrame(facing, foot === 'a' ? 0 : 2);
      const sx = (source % COLUMNS) * width;
      const sy = Math.floor(source / COLUMNS) * height;
      for (const stride of [0, 1] as const) {
        const target = intermediateFrame(facing, foot, stride);
        const dx = (target % COLUMNS) * width;
        const dy = Math.floor(target / COLUMNS) * height;
        ctx.drawImage(ctx.canvas, sx, sy, width, hips, dx, dy, width, hips);
        for (let y = hips; y < height; y++) {
          const blend = (y - hips) / (height - hips - 1);
          const inset = Math.round((width * (1 - STRIDE_WIDTHS[stride]) * blend) / 2);
          ctx.drawImage(ctx.canvas, sx, sy + y, width, 1, dx + inset, dy + y, width - inset * 2, 1);
        }
      }
    }
  }
}
