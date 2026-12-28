import { InstancedMesh } from 'three';
import { expect, test } from 'vitest';
import kyoto from '../../../maps/kyoto-dungeon.json';
import kagawa from '../../../maps/kagawa-dungeon.json';
import { forestGrove } from './forest';
import { dungeonPlan } from './plan';

for (const id of ['kyoto', 'kagawa'] as const) {
  test(id + ' の林・竹・切り株・祭壇は原図の障害物だけに立ち、宝箱の前は低く開ける', () => {
    const original = { kyoto, kagawa }[id];
    const { width, height } = original;
    const blocked = original.layers.find((l) => l.name === 'collision')!.data!;
    const plan = dungeonPlan(id);
    const { walls, lights, animate } = forestGrove(plan);
    const occupied = new Set<number>();
    let nearChest = 0;
    let treeTop = 0;
    for (const part of walls.children) {
      if (!(part instanceof InstancedMesh)) continue;
      expect(part.geometry.hasAttribute('color')).toBe(true);
      const a = part.instanceMatrix.array;
      for (let i = 0; i < a.length; i += 16) {
        const x = Math.round(a[i + 12]!);
        const z = Math.round(a[i + 14]!);
        if (x < 0 || z < 0 || x >= width || z >= height) continue;
        occupied.add(z * width + x);
        const top = a[i + 13]! + Math.abs(a[i + 5]!) / 2;
        if (plan.chests.some((c) => Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) <= 1))
          nearChest = Math.max(nearChest, top);
        treeTop = Math.max(treeTop, top);
      }
    }
    expect(occupied).toEqual(new Set(blocked.flatMap((v, i) => (v ? [i] : []))));
    expect(nearChest).toBeLessThan(0.94);
    expect(treeTop).toBeGreaterThan(2);
    const relic = lights.children[0]!;
    const y = relic.position.y;
    animate(0.5);
    expect(relic.position.y).not.toEqual(y);
  });
}
