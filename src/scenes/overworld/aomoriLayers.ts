import field from '../../../maps/aomori-field.json';
import town from '../../../maps/aomori-town.json';
import { finishBuild } from '../../../experiments/aomori-3d/finishBuild';

function door(map: typeof field | typeof town, name: string, target: string) {
  for (const layer of map.layers) {
    const point = layer.objects?.find((o) => o.type === 'transition' && o.name === name);
    if (point) return { x: point.x / map.tilewidth, y: point.y / map.tileheight, target };
  }
}

const doors = new Map([
  ['aomori-field', door(field, 'to_town', 'aomori-town')],
  ['aomori-town', door(town, 'to_field', 'aomori-field')],
]);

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
    const dx = Math.abs(x - exit.x);
    const dy = Math.abs(y - exit.y);
    // Separate distances prevent rebuilding repeatedly when walking along the boundary.
    if (Math.max(dx, dy) > 16) {
      if (this.pending || this.ready.size > 1 || this.failed) this.releaseOther(key);
      return;
    }
    // Both entrances face along the road. Leave the station and the prefecture gate to its west alone.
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
