/** 目的地の隣まで歩ける経路。通れない目的地や出口の上へは乗らない。 */
export function findMichiruRoute(
  start: readonly [number, number],
  target: readonly [number, number],
  width: number,
  height: number,
  canMove: (x: number, y: number, fromX: number, fromY: number) => boolean,
): Array<[number, number]> | null {
  const index = (x: number, y: number) => y * width + x;
  const startIndex = index(...start);
  const previous = new Map<number, number>([[startIndex, -1]]);
  const queue = [startIndex];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]!;
    const x = current % width;
    const y = Math.floor(current / width);
    if (Math.abs(x - target[0]) + Math.abs(y - target[1]) <= 1) {
      const path: Array<[number, number]> = [];
      let node = current;
      while (node !== startIndex) {
        path.push([node % width, Math.floor(node / width)]);
        node = previous.get(node)!;
      }
      return path.reverse();
    }
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = index(nx, ny);
      if (previous.has(next) || !canMove(nx, ny, x, y)) continue;
      previous.set(next, current);
      queue.push(next);
    }
  }
  return null;
}
