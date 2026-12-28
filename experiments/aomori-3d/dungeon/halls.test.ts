import { InstancedMesh } from 'three';
import { expect, test } from 'vitest';
import aichi from '../../../maps/aichi-dungeon.json';
import iwate from '../../../maps/iwate-dungeon.json';
import fukushima from '../../../maps/fukushima-dungeon.json';
import { hallStructure } from './halls';
import { dungeonPlan } from './plan';

test.each(['iwate', 'fukushima', 'aichi'] as const)('%s の壁・調度品・壁の松明を原図の各マスに置く', (id) => {
  const plan = dungeonPlan(id);
  const { width, layers } = { iwate, fukushima, aichi }[id];
  const { solid, torches } = hallStructure(plan);
  const cells = new Set<number>();
  for (const part of solid.children) {
    if (!(part instanceof InstancedMesh)) continue;
    const elements = part.instanceMatrix.array;
    for (let i = 0; i < part.count; i++) {
      const x = elements[16 * i + 12]!,
        z = elements[16 * i + 14]!;
      if (Number.isInteger(x) && Number.isInteger(z)) cells.add(z * width + x);
    }
  }
  const blocked = layers.find((l) => l.name === 'collision')!.data!.flatMap((gid, i) => (gid ? [i] : []));
  const decor = layers.find((l) => l.name === 'decor')!.data!;
  expect(cells).toEqual(new Set(blocked));
  expect(torches.map(({ x, z }) => z * width + x)).toEqual(
    decor.flatMap((gid, i) => (gid === 54 ? [i] : [])),
  );
});
