import { describe, it, expect } from 'vitest';
import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { dungeonPlan } from '../../experiments/aomori-3d/dungeon/plan';
import { passageEdges } from '../../experiments/aomori-3d/dungeon/passageEdges';

describe('ダンジョンの壁際の立体装飾', () => {
  it.each(['aomori', 'kyoto', 'tokyo', 'iwate', 'miyagi'] as const)(
    '%s で通路の中心と宝箱の周囲を塞がない',
    (area) => {
      const plan = dungeonPlan(area);
      const group = passageEdges(
        plan,
        [0x557799, 0x718099],
        area === 'iwate' ? 'hall' : area === 'kyoto' ? 'grove' : 'rock',
      );
      const matrix = new Matrix4(),
        bounds = new Box3(),
        center = new Vector3();
      const heights = new Set<number>();
      let count = 0;
      for (const mesh of group.children) {
        if (!(mesh instanceof InstancedMesh)) throw new Error('装飾は一括描画する');
        mesh.geometry.computeBoundingBox();
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          bounds.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix);
          bounds.getCenter(center);
          for (const p of [plan.boss, ...plan.chests, plan.spawn]) {
            expect(Math.hypot(p.x - center.x, p.z - center.z)).toBeGreaterThan(0.95);
          }
          for (let z = Math.ceil(bounds.min.z - 0.22); z <= bounds.max.z + 0.22; z++) {
            for (let x = Math.ceil(bounds.min.x - 0.22); x <= bounds.max.x + 0.22; x++) {
              expect(plan.wall(x, z)).toBe(true);
            }
          }
          heights.add(Math.round(bounds.max.y * 100));
          count++;
        }
      }
      expect(count).toBeGreaterThan(10);
      expect(heights.size).toBeGreaterThan(1);
    },
  );
});
