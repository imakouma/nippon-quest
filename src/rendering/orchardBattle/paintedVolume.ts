import { NQ } from '../palette';
import type { Grid } from '../grid';
import { model, type Vec } from './geometry';

/** Raise the painted contours into a curved body. Solve the Poisson equation with
 * zero displacement along each outline. For a circle, the square root of the
 * resulting paraboloid is a hemisphere. Narrow parts stay thin automatically. */
export function paintedVolume(grid: Grid) {
  const height = grid.length;
  const width = grid[0]!.length;
  const stride = width + 1;
  const inside: number[] = [];
  const surface = new Float32Array((height + 1) * stride);
  for (let y = 1; y < height; y++) {
    for (let x = 1; x < width; x++) {
      if (grid[y]![x] && grid[y]![x - 1] && grid[y - 1]![x] && grid[y - 1]![x - 1])
        inside.push(y * stride + x);
    }
  }
  for (let pass = 0; pass < 48; pass++) {
    for (const i of inside) {
      const sum = surface[i - 1]! + surface[i + 1]! + surface[i - stride]! + surface[i + stride]!;
      surface[i] = Math.max(0, 1.62 * (1 + sum * 0.25) - 0.62 * surface[i]!);
    }
  }
  const norms = new Float32Array(surface.length);
  const depthScale = Math.min(0.93, (width * 0.33) / Math.sqrt(Math.max(1, ...surface)));
  for (const i of inside) norms[i] = Math.sqrt(surface[i]!) * depthScale;
  const edge = 0.38;
  const mesh = model();
  const point = (x: number, y: number, side: number): Vec => [
    x - width / 2,
    height - y,
    side * (edge + norms[y * stride + x]!),
  ];
  // Back views keep costume bands and their colours, without copying eyes and mouths.
  function backPaint(x: number, y: number, color: string) {
    if (color !== NQ.ink && color !== NQ.white && color !== NQ.blush) return color;
    for (let dist = 1; dist < width; dist++) {
      for (const other of [
        grid[y]![x - dist],
        grid[y]![x + dist],
        grid[y - dist]?.[x],
        grid[y + dist]?.[x],
      ]) {
        if (other && other !== NQ.ink && other !== NQ.white && other !== NQ.blush) return other;
      }
    }
    return color;
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const color = grid[y]![x];
      if (!color) continue;
      const rear = backPaint(x, y, color);
      const a = point(x, y, 1),
        b = point(x, y + 1, 1),
        c = point(x + 1, y + 1, 1),
        d = point(x + 1, y, 1);
      const e = point(x, y, -1),
        f = point(x, y + 1, -1),
        g = point(x + 1, y + 1, -1),
        h = point(x + 1, y, -1);
      mesh.face(color, a, b, c, d);
      mesh.face(rear, h, g, f, e);
      if (!grid[y - 1]?.[x]) mesh.face(rear, e, a, d, h);
      if (!grid[y + 1]?.[x]) mesh.face(rear, b, f, g, c);
      if (!grid[y]![x - 1]) mesh.face(rear, e, f, b, a);
      if (!grid[y]![x + 1]) mesh.face(rear, d, c, g, h);
    }
  return mesh;
}
