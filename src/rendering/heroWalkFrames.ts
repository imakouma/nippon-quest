import { DIRS, walkFrame, type Dir } from './characters';

const COLUMNS = 3;
const BASE_FRAMES = DIRS.length * COLUMNS;
const STRIDE_WIDTHS = [0.72, 0.86, 1] as const;
const FOOT_LIFTS = [4, 8, 12] as const;
type Foot = 'a' | 'b';
type Stride = 0 | 1 | 2;

export const HERO_WALK_ROWS = Math.ceil((BASE_FRAMES + DIRS.length * 6) / COLUMNS);

function intermediateFrame(facing: Dir, foot: Foot, stride: Stride): number {
  return BASE_FRAMES + DIRS.indexOf(facing) * 6 + (foot === 'a' ? 0 : 3) + stride;
}

export function heroWalkFrame(facing: Dir, foot: Foot, progress: number): number {
  const extension = Math.min(progress, 1 - progress);
  return intermediateFrame(facing, foot, extension >= 1 / 3 ? 2 : extension >= 1 / 6 ? 1 : 0);
}

/** Keep the planted boot at its original height and lift the opposite boot over the course of each stride. */
export function drawHeroWalkFrames(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const hips = Math.round(height * 0.78);
  const legHeight = height - hips;
  for (const facing of DIRS) {
    for (const foot of ['a', 'b'] as const) {
      const source = walkFrame(facing, foot === 'a' ? 0 : 2);
      const sx = (source % COLUMNS) * width;
      const sy = Math.floor(source / COLUMNS) * height;
      // The front and rear passing poses start with both boots on the same baseline.
      const legX = facing === 'up' || facing === 'down' ? width : sx;
      const liftedLeft = (foot === 'b') !== (facing === 'right');
      for (const stride of [0, 1, 2] as const) {
        const target = intermediateFrame(facing, foot, stride);
        const dx = (target % COLUMNS) * width;
        const dy = Math.floor(target / COLUMNS) * height;
        ctx.drawImage(ctx.canvas, sx, sy, width, hips, dx, dy, width, hips);
        for (let x = 0; x < width; x++) {
          const center = width / 2;
          const distance = (x - center) * (liftedLeft ? -1 : 1);
          const lift = Math.round(FOOT_LIFTS[stride] * Math.max(0, Math.min(1, distance / 6)));
          const sourceX = Math.floor(center + (x - center) / STRIDE_WIDTHS[stride]);
          if (sourceX < 0 || sourceX >= width) continue;
          ctx.drawImage(
            ctx.canvas,
            legX + sourceX,
            sy + hips,
            1,
            legHeight,
            dx + x,
            dy + hips,
            1,
            legHeight - lift,
          );
        }
      }
    }
  }
}
