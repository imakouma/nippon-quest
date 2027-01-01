import type { Dir } from './world';

/** Movement has eight directions. Saved poses, conversations and doors stay cardinal. */
export type WalkDirection = Dir | `${'up' | 'down'}-${'left' | 'right'}`;

export const WALK_DELTA: Record<WalkDirection, [number, number]> = {
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  'up-left': [-1, -1],
  'up-right': [1, -1],
  'down-left': [-1, 1],
  'down-right': [1, 1],
};

/** Eight equal 45° sectors. Keep ordinary swipes along the axes forgiving. */
export function walkDirection(x: number, y: number): WalkDirection | null {
  if (!x && !y) return null;
  const horizontal = x < 0 ? 'left' : 'right';
  const vertical = y < 0 ? 'up' : 'down';
  const slope = Math.SQRT2 - 1;
  if (Math.abs(y) <= Math.abs(x) * slope) return horizontal;
  if (Math.abs(x) <= Math.abs(y) * slope) return vertical;
  return `${vertical}-${horizontal}`;
}

export function stepFacing(dx: number, dy: number, previous: Dir): Dir {
  const [px, py] = WALK_DELTA[previous];
  if (px * dx + py * dy > 0) return previous;
  if (dy) return dy > 0 ? 'down' : 'up';
  return dx > 0 ? 'right' : 'left';
}

export function facingAngle(dir: Dir) {
  const [dx, dy] = WALK_DELTA[dir];
  return Math.atan2(dx, dy);
}
