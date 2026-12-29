import { Box3, InstancedMesh, Matrix4, Scene } from 'three';
import { expect, test } from 'vitest';
import { createField } from './fieldModel';
import { regionIds } from './regions';
import { buildLandmarks } from './landmarks';
import { Scenery } from './scenery';
import { mountChests } from './dungeon/treasure';
import { dungeonPlan } from './dungeon/plan';
import { gorgeStone } from './dungeon/gorge';
import { limestoneStone } from './dungeon/limestone';
import { forestGrove } from './dungeon/forest';

test.each(regionIds)('%s の宝箱と特産品のふたは開閉しても名所に入らない', (id) => {
  const f = createField(id);
  const { bounds } = buildLandmarks(new Scenery(), new Scenery(), f);
  const items = f.objects
    .filter((o) => o.type === 'chest' || o.type === 'specialty')
    .map((o) => ({ id: o.name, x: o.x / f.tileSize, z: o.y / f.tileSize }));
  const scene = new Scene();
  const api = mountChests(scene, items, () => {}, f.height, bounds);
  for (const item of items) {
    const root = scene.getObjectByName(item.id)!;
    for (const opened of [false, true]) {
      api.setChest(item.x, item.z, opened);
      const box = new Box3().setFromObject(root);
      expect(
        bounds.some((b) => b.intersectsBox(box)),
        item.id,
      ).toBe(false);
      expect(Math.round(root.position.z)).toBe(item.z);
    }
  }
});
for (const [id, build] of [
  ['ibaraki', gorgeStone],
  ['tokushima', gorgeStone],
  ['shiga', limestoneStone],
  ['kyoto', forestGrove],
  ['kagawa', forestGrove],
] as const) {
  test(id + ' の岩や枝が宝箱に入り込まない', () => {
    const plan = dungeonPlan(id);
    const { walls } = build(plan);
    const scene = new Scene();
    const api = mountChests(scene, plan.chests, () => {});
    const boxes = plan.chests.flatMap((c) =>
      [false, true].map((open) => {
        api.setChest(c.x, c.z, open);
        return new Box3().setFromObject(scene.getObjectByName(c.id)!);
      }),
    );
    const matrix = new Matrix4(),
      part = new Box3();
    let checked = 0;
    for (const mesh of walls.children) {
      if (!(mesh instanceof InstancedMesh)) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        part.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
        if (boxes.some((b) => part.intersectsBox(b))) throw Error(JSON.stringify(part));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
}
