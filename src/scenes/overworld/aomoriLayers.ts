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

// Reuse the maps already loaded by the 3D renderer, including each town's actual exit width.
const doors = new Map<string, ReturnType<typeof door>>();
for (const id of walkTowns) {
  const { area, map } = areas[id];
  const { field, town } = area.mapKeys;
  doors.set(field, door(map, 'to_town', town));
  doors.set(town, door(townMaps[id], 'to_field', field));
}

type Build<T> = (key: string) => Generator<void, T>;

/** A single stage owns the current map and at most its neighbour, including unfinished work. */
export class AomoriLayers<T extends { disposeScene(): void }> {
  private readonly ready = new Map<string, T>();
  private pending?: { key: string; steps: Generator<void, T> };
  private failed = false;

  open(key: string, build: Build<T>): T {
    const pending = this.pending;
    this.pending = undefined;
    this.failed = false;
    const layer = this.ready.get(key) ?? finishBuild(pending?.key === key ? pending.steps : build(key));
    this.ready.set(key, layer);
    return layer;
  }

  approach(key: string, x: number, y: number, build: Build<T>, budget: number) {
    const exit = doors.get(key);
    if (!exit) return;
    const dx = Math.max(0, exit.x - x, x - exit.right);
    const dy = Math.abs(y - exit.y);
    // Separate distances prevent rebuilding repeatedly when walking along the boundary.
    if (Math.max(dx, dy) > 16) {
      if (this.pending || this.ready.size > 1 || this.failed) this.releaseOther(key);
      return;
    }
    // Stay near the approach road, clear of other destinations such as Shin-Aomori station.
    if (dx > 4 || dy > 9 || this.failed || this.ready.has(exit.target)) return;
    try {
      const end = performance.now() + budget;
      const job = (this.pending ??= { key: exit.target, steps: build(exit.target) });
      do {
        const next = job.steps.next();
        if (next.done) {
          this.ready.set(job.key, next.value);
          this.pending = undefined;
          return;
        }
      } while (performance.now() < end);
    } catch {
      // A speculative failure must not break the active field. Retry normally on entry.
      this.pending = undefined;
      this.failed = true;
    }
  }

  releaseOther(active?: string) {
    this.pending = undefined;
    this.failed = false;
    for (const [key, layer] of this.ready) {
      if (key === active) continue;
      layer.disposeScene();
      this.ready.delete(key);
    }
  }

  dispose() {
    this.releaseOther();
  }
}
