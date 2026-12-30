import copperSword from '../../content/items/common-dou-no-ken.json';
import { test, expect } from 'vitest';
import { Box3, InstancedMesh } from 'three';
import { lavaWalls } from './dungeon/basalt';
import { makeTreasure } from './dungeon/treasure';
import map from '../../maps/aomori-dungeon.json';
import { dungeonPlan } from './dungeon/plan';

const plan = dungeonPlan('aomori');

test('恐山は本編の全マスと宝箱、出入口、石碑、主の位置を引き継ぐ', () => {
  expect([plan.width, plan.height]).toEqual([52, 40]);
  expect(plan.spawn).toEqual({ x: 25, z: 35 });
  expect(plan.exit).toEqual({ x: 25, z: 38, width: 2 });
  expect(plan.event).toEqual({ x: 32, z: 20 });
  expect(plan.boss).toEqual({ x: 34, z: 21 });
  expect(plan.chests.map((c) => [c.id, c.x, c.z, c.item, c.quantity])).toEqual([
    ['chest_aomori_treasure', 34, 20, copperSword.name, 1],
    ['chest_aomori_dungeon', 41, 5, 'りんご', 2],
    ['chest_aomori_dungeon2', 12, 19, 'りんご', 2],
  ]);
  const blocks = map.layers.find((l) => l.name === 'collision')!.data!;
  const anchors = map.layers
    .find((l) => l.name === 'objects')!
    .objects!.filter((o) => o.type === 'chest' || o.type === 'boss');
  const actual = blocks.map((_, i) => plan.walkable(i % map.width, Math.floor(i / map.width)));
  expect(actual).toEqual(
    blocks.map(
      (b, i) => !b && !anchors.some((o) => o.x / map.tilewidth + (o.y / map.tileheight) * map.width === i),
    ),
  );
  expect(actual.filter(Boolean)).toHaveLength(610);
  expect(plan.walkable(-1, 12) || plan.walkable(52, 12) || plan.walkable(25, 40)).toBe(false);
});

test('入口から四方向の移動で宝箱3個、石碑、主、出口の左右へ行ける', () => {
  const { width, spawn } = plan;
  const reached = new Set([spawn.z * width + spawn.x]);
  const near = (i: number) => [i + 1, i - 1, i + width, i - width];
  for (const i of reached)
    for (const n of near(i)) {
      if (plan.walkable(n % width, Math.floor(n / width))) reached.add(n);
    }
  for (const obj of [...plan.chests, plan.boss]) {
    expect(near(obj.z * width + obj.x).some((i) => reached.has(i))).toBe(true);
  }
  for (const { x, z } of [plan.event!, plan.exit, { x: plan.exit.x + 1, z: plan.exit.z }])
    expect(reached.has(z * width + x)).toBe(true);
});

test.each(['aomori', 'hokkaido', 'kanagawa'] as const)(
  '%s の黒岩と噴気孔は原図の障害物に対応し、小石にも面の明暗を付ける',
  (id) => {
    const plan = dungeonPlan(id);
    const { walls, vents } = lavaWalls(plan);
    const rocks = new Set<number>();
    for (const node of walls.children) {
      if (!(node instanceof InstancedMesh)) continue;
      expect(node.geometry.hasAttribute('color')).toBe(true);
      const m = node.instanceMatrix.array;
      for (let i = 0; i < node.count; i++) {
        const x = m[16 * i + 12]!,
          z = m[16 * i + 14]!;
        if (
          Number.isInteger(x) &&
          Number.isInteger(z) &&
          x >= 0 &&
          x < plan.width &&
          z >= 0 &&
          z < plan.height
        )
          rocks.add(z * plan.width + x);
      }
    }
    const occupied = plan.background.flatMap((_, i) =>
      plan.wall(i % plan.width, Math.floor(i / plan.width)) || [56, 258].includes(plan.decor[i]!) ? [i] : [],
    );
    expect(rocks).toEqual(new Set(occupied));
    expect(vents.map((v) => v.z * plan.width + v.x)).toEqual(
      plan.decor.flatMap((t, i) => (t === 258 ? [i] : [])),
    );
  },
);
test('宝箱のふたが持ち上がり、同じ開封状態を再度受け取っても動かない', () => {
  const chest = makeTreasure();
  const closed = new Box3().setFromObject(chest.root);
  chest.setOpen(true);
  const open = new Box3().setFromObject(chest.root);
  expect(open.max.y).toBeGreaterThan(closed.max.y + 0.12);
  chest.setOpen(true);
  expect(new Box3().setFromObject(chest.root)).toEqual(open);
  chest.setOpen(false);
  expect(new Box3().setFromObject(chest.root)).toEqual(closed);
});
