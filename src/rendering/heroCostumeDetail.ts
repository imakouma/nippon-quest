import type { Grid } from './grid';

/** Draw changed costume pixels at the sprite resolution, with bevels at material edges. */
export function paintCostumeDetail(
  ctx: CanvasRenderingContext2D,
  worn: Grid,
  bare: Grid,
  resolution: number,
): void {
  const changed = (x: number, y: number) => {
    const color = worn[y]?.[x];
    return color !== undefined && color !== bare[y]?.[x] ? color : undefined;
  };
  worn.forEach((row, y) =>
    row.forEach((_, x) => {
      const color = changed(x, y);
      if (color === undefined) return;
      const px = x * resolution;
      const py = y * resolution;
      if (color === null) {
        ctx.clearRect(px, py, resolution, resolution);
        return;
      }
      ctx.fillStyle = color;
      ctx.fillRect(px, py, resolution, resolution);
      // Highlight and shade exposed sides in one-pixel bands so the costume
      // retains the original pattern without a flat enlarged block at its edges.
      if (changed(x, y - 1) == null && changed(x - 1, y) != null) {
        ctx.fillStyle = '#ffffff24';
        ctx.fillRect(px, py, resolution, 1);
      }
      if (changed(x, y + 1) == null && changed(x + 1, y) != null) {
        ctx.fillStyle = '#11102040';
        ctx.fillRect(px, py + resolution - 1, resolution, 1);
      }
    }),
  );
}
