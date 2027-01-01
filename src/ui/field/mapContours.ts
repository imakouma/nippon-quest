/** Maps still use the original cell grid for hit testing. Only the painted outline is rounded. */
type Point = [number, number];
type CellAt = (x: number, y: number) => number;

/**
 * Walk exposed edges clockwise, keeping the cell on the right. Opposite winding
 * leaves lakes transparent. Turning right at a shared corner keeps islands apart.
 * An edge is its start vertex × 4 plus east, south, west or north.
 */
export function gridOutlines<K extends number | string>(
  width: number,
  height: number,
  cellAt: (x: number, y: number) => K,
) {
  const stride = width + 1;
  const offsets = [1, stride, -1, -stride];
  const groups = new Map<K, Set<number>>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = cellAt(x, y);
      if (typeof k === 'number' && k < 0) continue;
      let edges = groups.get(k);
      if (!edges) {
        edges = new Set();
        groups.set(k, edges);
      }
      const top = y * stride + x;
      if (!y || cellAt(x, y - 1) !== k) edges.add(4 * top);
      if (x + 1 === width || cellAt(x + 1, y) !== k) edges.add(4 * (top + 1) + 1);
      if (y + 1 === height || cellAt(x, y + 1) !== k) edges.add(4 * (top + stride + 1) + 2);
      if (!x || cellAt(x - 1, y) !== k) edges.add(4 * (top + stride) + 3);
    }
  }
  const outlines = new Map<K, Point[][]>();
  for (const [key, edges] of groups) {
    const rings: Point[][] = [];
    for (const start of edges) {
      const points: Point[] = [];
      let edge = start;
      while (edges.delete(edge)) {
        const from = Math.floor(edge / 4);
        points.push([from % stride, Math.floor(from / stride)]);
        const direction = edge % 4;
        const to = from + offsets[direction]!;
        if (to === Math.floor(start / 4)) break;
        const right = 4 * to + ((direction + 1) % 4);
        const straight = 4 * to + direction;
        edge = edges.has(right) ? right : edges.has(straight) ? straight : 4 * to + ((direction + 3) % 4);
      }
      rings.push(points);
    }
    outlines.set(key, rings);
  }
  return outlines;
}

/** A short quadratic spline preserves a one-tile road, island or strait. */
export function contourPath(rings: Point[][]) {
  const path = new Path2D();
  for (const ring of rings) {
    // Round stair-stepped diagonals within a fraction of one tile. Keep tiny islands intact.
    const points =
      ring.length < 8
        ? ring
        : ring.map(([x, y], i): Point => {
            const prev = ring[(i + ring.length - 1) % ring.length]!;
            const next = ring[(i + 1) % ring.length]!;
            return [(prev[0] + 3 * x + next[0]) / 5, (prev[1] + 3 * y + next[1]) / 5];
          });
    const last = points[points.length - 1]!;
    const first = points[0]!;
    path.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
    points.forEach(([x, y], i) => {
      const next = points[i + 1] ?? first;
      path.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2);
    });
    path.closePath();
  }
  return path;
}

export function mapContext(canvas: HTMLCanvasElement, width: number, height: number, resolution: number) {
  canvas.width = width * resolution;
  canvas.height = height * resolution;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(resolution, resolution);
  ctx.lineJoin = 'round';
  return ctx;
}

export function mapGradient(ctx: CanvasRenderingContext2D, height: number, light: string, shade: string) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, shade);
  return gradient;
}

/** A common land base prevents seams along shared borders. Leave the sea transparent. */
export function paintCoast(ctx: CanvasRenderingContext2D, width: number, height: number, cellAt: CellAt) {
  const land = gridOutlines(width, height, (x, y) => (cellAt(x, y) < 0 ? -1 : 0)).get(0);
  if (!land) return;
  const coast = contourPath(land);
  ctx.save();
  ctx.strokeStyle = '#baf9ed66';
  ctx.lineWidth = 2.5;
  ctx.stroke(coast);
  ctx.translate(0, 0.72);
  ctx.fillStyle = '#255475';
  ctx.fill(coast);
  ctx.restore();
  ctx.lineWidth = 0.72;
  ctx.strokeStyle = '#d9fbeb';
  ctx.stroke(coast);
  ctx.fillStyle = '#587e7a';
  ctx.fill(coast);
  return coast;
}
