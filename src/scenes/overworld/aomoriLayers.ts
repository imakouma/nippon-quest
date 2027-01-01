import { dungeonMap } from '../../../experiments/aomori-3d/dungeon/plan';
import { walkTowns } from '../../shared/walkTowns';
import { areas } from '../../../experiments/aomori-3d/regions';
import { townMaps } from '../../../experiments/aomori-3d/interior/towns';
import { finishBuild } from '../../../experiments/aomori-3d/finishBuild';

type DoorMap = {
  tilewidth: number;
  tileheight: number;
  layers: { objects?: { type: string; name: string; x: number; y: number; width?: number }[] }[];
};

function door(map: DoorMap, name: string, target: string) {
  for (const layer of map.layers) {
    const point = layer.objects?.find((o) => o.type === 'transition' && o.name === name);
    if (point) {
      const x = point.x / map.tilewidth;
      return {
        x,
        right: x + Math.max(0, (point.width ?? map.tilewidth) / map.tilewidth - 1),
        y: point.y / map.tileheight,
        target,
      };
    }
  }
}

type Door = NonNullable<ReturnType<typeof door>>;
const doors = new Map<string, Door[]>();
const neighbours = new Map<string, DoorMap>();
for (const id of walkTowns) {
  const { area, map } = areas[id];
  const { field, town, dungeon } = area.mapKeys;
  const entries: Door[] = [];
  for (const [name, key, data] of [
    ['to_town', town, townMaps[id]],
    ['to_dungeon', dungeon, dungeonMap(id)],
    ['to_secret', id + '-secret', dungeonMap(id, true)],
  ] as const) {
    const entrance = door(map, name, key);
    const exit = door(data, 'to_field', field);
    if (entrance) entries.push(entrance);
    if (exit) doors.set(key, [exit]);
    neighbours.set(key, data);
  }
  doors.set(field, entries);
}

// Phaser parses a copy of the original Tiled JSON. Reuse data already bundled with the 3D view.
export function primeAdjacentMaps(key: string, add: (key: string, map: DoorMap) => void) {
  const field = neighbours.has(key) ? doors.get(key)?.[0]?.target : key;
  if (!field) return;
  for (const entry of doors.get(field) ?? []) {
    const data = neighbours.get(entry.target);
    if (data && key !== entry.target) add(entry.target, data);
  }
}

type Build<T> = (key: string) => Generator<void, T>;

/** A single stage owns the current map and at most its neighbour, including unfinished work. */
export class AomoriLayers<T extends { disposeScene(): void }> {
  private active?: { key: string; layer: T };
  private spare?: { key: string; layer?: T; steps?: Generator<void, T> };

  open(key: string, build: Build<T>): T {
    if (this.active?.key === key) return this.active.layer;
    if (this.spare?.key !== key) this.releaseOther(this.active?.key);
    const layer = this.spare?.layer ?? finishBuild(this.spare?.steps ?? build(key));
    this.spare = this.active;
    this.active = { key, layer };
    return layer;
  }

  approach(
    key: string,
    x: number,
    y: number,
    build: Build<T>,
    budget: number,
    isClosed?: (x: number, y: number) => boolean,
  ) {
    if (this.active?.key !== key) return;
    const exits = doors.get(key);
    if (!exits) return;
    let nearest: Door | undefined;
    let distance = Infinity;
    let keep = false;
    for (const exit of exits) {
      const dx = Math.max(0, exit.x - x, x - exit.right);
      const dy = Math.abs(y - exit.y);
      if (Math.max(dx, dy) > 16 || isClosed?.(exit.x, exit.y)) continue;
      if (exit.target === this.spare?.key) keep = true;
      const d = dx * dx + dy * dy;
      if (dx <= 4 && dy <= 9 && d < distance) {
        distance = d;
        nearest = exit;
      }
    }
    if (this.spare && (!keep || (nearest && nearest.target !== this.spare.key))) this.releaseOther(key);
    if (!nearest) return;
    try {
      const end = performance.now() + budget;
      const job = (this.spare ??= { key: nearest.target, steps: build(nearest.target) });
      if (!job.steps) return;
      do {
        const next = job.steps.next();
        if (next.done) {
          this.spare = { key: job.key, layer: next.value };
          return;
        }
      } while (performance.now() < end);
    } catch {
      // Keep only the key on failure. Retry on a real entry or after moving away.
      this.spare = { key: nearest.target };
    }
  }

  releaseOther(active?: string) {
    this.spare?.layer?.disposeScene();
    this.spare = undefined;
    if (this.active && this.active.key !== active) {
      this.active.layer.disposeScene();
      this.active = undefined;
    }
  }

  dispose() {
    this.releaseOther();
  }
}
