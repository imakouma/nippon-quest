import { canTraverseElevation, interpolateElevation } from '../../src/core/world/terrainElevation';
import { STEP_DURATION_MS } from '../../src/core/world/playerLocomotion';

import { height, level, start, walkable, type Point } from './field';
export type { Point } from './field';
export { start } from './field';

export const directions = {
  north: { x: 0, z: -1 },
  south: { x: 0, z: 1 },
  east: { x: 1, z: 0 },
  west: { x: -1, z: 0 },
} as const;
export type Direction = keyof typeof directions;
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

export function nextTile(from: Point, direction: Direction) {
  const delta = directions[direction];
  return { x: from.x + delta.x, z: from.z + delta.z };
}

export function canStep(from: Point, to: Point) {
  if (Math.abs(from.x - to.x) + Math.abs(from.z - to.z) !== 1 || !walkable(to)) return false;
  return canTraverseElevation(level(from.x, from.z), level(to.x, to.z));
}

// Input changes take effect at tile boundaries, including taps between two frames.
export class Walk {
  constructor(
    public tile: Point = start,
    private readonly passable: (from: Point, to: Point) => boolean = canStep,
    private readonly elevation: (x: number, z: number) => number = height,
  ) {}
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
    if (this.passable(this.tile, to)) this.destination = to;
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
      y: interpolateElevation(this.elevation(from.x, from.z), this.elevation(to.x, to.z), t),
    };
  }
}
