import { canTraverseElevation, interpolateElevation } from '../../src/core/world/terrainElevation';
import { STEP_DURATION_MS } from '../../src/core/world/playerLocomotion';

export const directions = {
  north: { x: 0, z: -1 },
  south: { x: 0, z: 1 },
  east: { x: 1, z: 0 },
  west: { x: -1, z: 0 },
} as const;
export type Direction = keyof typeof directions;
export type Point = { x: number; z: number };
export const start: Point = { x: 0, z: 0 };
const clockwise: Direction[] = ['north', 'east', 'south', 'west'];

export function worldDirection(input: Direction, turns: number) {
  return clockwise[(clockwise.indexOf(input) - (turns % 4) + 4) % 4]!;
}

// Keep the angle unwrapped across north. Reversing mid-turn starts at the visible angle.
export class Orbit {
  turns = 0;
  angle = 0;
  private from = 0;
  private progress = 1;

  get turning() {
    return this.progress < 1;
  }

  turn(amount: number) {
    this.from = this.angle;
    this.turns += amount;
    this.progress = Math.abs(this.from - (this.turns * Math.PI) / 2) < 1e-8 ? 1 : 0;
  }

  home() {
    this.turn(Math.round(this.angle / (2 * Math.PI)) * 4 - this.turns);
  }

  advance(delta: number) {
    if (!this.turning) return;
    this.progress = Math.min(1, this.progress + delta / 440);
    const t = this.progress;
    const eased = t * t * (3 - 2 * t);
    this.angle = this.from + ((this.turns * Math.PI) / 2 - this.from) * eased;
  }
}

export const trees = [
  [-7, -2],
  [-8, 2],
  [-5, 4],
  [-3, 6],
  [1, 5],
  [8, -3],
  [10, 2],
  [8, 5],
  [-7, -7],
  [-4, -8],
  [1, -7],
  [7, -7],
  [10, -8],
  [-9, -4],
  [-11, 5],
  [11, -4],
  [12, 6],
  [-9, 7],
  [5, 8],
] as const;
export const fences = [
  [-3, 2],
  [-2, 2],
  [7, 2],
  [8, 2],
  [-4, -5],
  [-3, -5],
  [0, -5],
  [1, -5],
] as const;
export const sign = { x: 2, z: -1 };
export const rocks = [
  [-6, 1],
  [6, -2],
  [1, 3],
  [7, -4],
  [-8, -6],
  [9, 4],
  [-7, 6],
] as const;
export const cottage = { x: -4.5, z: -3 };
export const obstacles = [sign, ...[...trees, ...fences, ...rocks].map(([x, z]) => ({ x, z }))];
for (let x = -6; x <= -3; x++) {
  for (let z = -4; z <= -2; z++) obstacles.push({ x, z });
}

export function riverCenter(z: number) {
  if (z >= 6) return 2;
  return z >= 4 ? 3 : 4;
}

export function terrain(x: number, z: number) {
  if (Math.abs(x - riverCenter(z)) <= 1) return z === 0 ? 'bridge' : 'water';
  if (x === -1 && z <= -4 && z >= -6) return 'stairs';
  if (z <= -5 || (Math.abs(x) >= 8 && z <= -4)) return 'hill';
  return 'meadow';
}

export function level(x: number, z: number) {
  const tile = terrain(x, z);
  if (tile === 'stairs') return -3 - z;
  return tile === 'hill' || (tile === 'water' && z <= -5) ? 4 : 0;
}

export function height(x: number, z: number) {
  return level(x, z) * 0.46 + (terrain(x, z) === 'bridge' ? 0.14 + 0.12 * (1 - (x - 4) ** 2) : 0);
}

export function nextTile(from: Point, direction: Direction) {
  const delta = directions[direction];
  return { x: from.x + delta.x, z: from.z + delta.z };
}

export function walkable({ x, z }: Point) {
  return (
    x >= -9 &&
    x <= 10 &&
    z >= -8 &&
    z <= 6 &&
    terrain(x, z) !== 'water' &&
    !obstacles.some((point) => point.x === x && point.z === z)
  );
}

export function canStep(from: Point, to: Point) {
  if (Math.abs(from.x - to.x) + Math.abs(from.z - to.z) !== 1 || !walkable(to)) return false;
  if (from.x !== to.x && [from, to].some((p) => terrain(p.x, p.z) === 'stairs')) return false;
  return canTraverseElevation(level(from.x, from.z), level(to.x, to.z));
}

// Input changes take effect at tile boundaries, including taps between two frames.
export class Walk {
  tile = start;
  facing: Direction = 'south';
  private destination: Point | undefined;
  private elapsed = 0;
  private steps = 0;

  get moving() {
    return !!this.destination;
  }
  get phase() {
    return Math.PI * (this.steps + this.elapsed / STEP_DURATION_MS);
  }

  begin(direction: Direction) {
    if (this.moving) return;
    this.facing = direction;
    const to = nextTile(this.tile, direction);
    if (canStep(this.tile, to)) this.destination = to;
  }

  advance(delta: number, next?: () => Direction | undefined) {
    if (!this.destination) {
      const input = next?.();
      if (input) this.begin(input);
      return;
    }
    this.elapsed += delta;
    while (this.destination && this.elapsed >= STEP_DURATION_MS) {
      this.tile = this.destination;
      this.destination = undefined;
      this.steps++;
      this.elapsed -= STEP_DURATION_MS;
      const input = next?.();
      if (input) this.begin(input);
      if (!this.destination) this.elapsed = 0;
    }
  }

  position() {
    const from = this.tile;
    const to = this.destination ?? from;
    const t = this.elapsed / STEP_DURATION_MS;
    return {
      x: from.x + (to.x - from.x) * t,
      z: from.z + (to.z - from.z) * t,
      y: interpolateElevation(height(from.x, from.z), height(to.x, to.z), t),
    };
  }
}
