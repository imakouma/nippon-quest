import { expect, test } from 'vitest';
import type { InstancedMesh } from 'three';
import { lavaWalls } from './basalt';
import { dungeonPlan } from './plan';

test('九州の火山は固有の岩肌を持ち、噴気孔は原図どおりに配置される', () => {
  const colors = new Set<string>();
  for (const id of ['aomori', 'nagasaki', 'kumamoto', 'kagoshima'] as const) {
    const plan = dungeonPlan(id);
    const { walls, vents } = lavaWalls(plan);
    expect(vents.map(({ x, z }) => z * plan.width + x)).toEqual(
      plan.decor.flatMap((gid, i) => (gid === 258 ? [i] : [])),
    );
    const first = walls.children[0] as InstancedMesh;
    colors.add(first.instanceColor!.array.slice(0, 3).join(','));
  }
  expect(colors.size).toBe(4);
});
