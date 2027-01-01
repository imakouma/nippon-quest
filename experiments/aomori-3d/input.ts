import type { VirtualStickDirection } from '../../src/ui/field/VirtualStick';
import { type Direction, type Orbit, worldDirection } from './walk';

const stickAxes: Record<VirtualStickDirection, Direction> = {
  left: 'west',
  right: 'east',
  up: 'north',
  down: 'south',
  // The standalone four-way camera demos keep the original vertical tie-break.
  'up-left': 'north',
  'up-right': 'north',
  'down-left': 'south',
  'down-right': 'south',
};
const keys: Record<string, Direction> = {
  ArrowUp: 'north',
  ArrowDown: 'south',
  ArrowLeft: 'west',
  ArrowRight: 'east',
  KeyW: 'north',
  KeyS: 'south',
  KeyA: 'west',
  KeyD: 'east',
};

export function swipeTurn(dx: number, dy: number) {
  if (Math.abs(dx) < 48 || Math.abs(dx) < 1.4 * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

export class FieldInput {
  private held = new Map<string, Direction>();
  private queued?: Direction;

  constructor(private orbit: Orbit) {}

  private press(id: string, direction: Direction) {
    if (this.held.get(id) === direction) return;
    this.held.delete(id);
    this.held.set(id, direction);
    this.queued = direction;
  }

  stick = (direction: VirtualStickDirection | null) => {
    if (direction) this.press('stick', stickAxes[direction]);
    else this.held.delete('stick');
  };

  key(code: string, down: boolean, repeat = false) {
    const direction = keys[code];
    if (!direction) return false;
    if (!down) this.held.delete(code);
    else if (!repeat) this.press(code, direction);
    return true;
  }

  reset = () => {
    this.held.clear();
    this.queued = undefined;
  };

  // A brief tap between animation frames still moves one tile.
  next = () => {
    if (this.orbit.turning) return;
    const direction = this.queued ?? Array.from(this.held.values()).at(-1);
    this.queued = undefined;
    return direction && worldDirection(direction, this.orbit.turns);
  };
}
