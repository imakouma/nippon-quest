import { expect, test } from 'vitest';
import { InstancedMesh, Matrix4 } from 'three';
import ibaraki from '../../../maps/ibaraki-dungeon.json';
import niigata from '../../../maps/niigata-dungeon.json';
import toyama from '../../../maps/toyama-dungeon.json';
import nagano from '../../../maps/nagano-dungeon.json';
import mie from '../../../maps/mie-dungeon.json';
import osaka from '../../../maps/osaka-dungeon.json';
import wakayama from '../../../maps/wakayama-dungeon.json';
import hiroshima from '../../../maps/hiroshima-dungeon.json';
import tokushima from '../../../maps/tokushima-dungeon.json';
import miyazaki from '../../../maps/miyazaki-dungeon.json';
import { dungeonPlan } from './plan';
import { gorgeStone } from './gorge';

const maps = { ibaraki, niigata, toyama, nagano, mie, osaka, wakayama, hiroshima, tokushima, miyazaki };
test.each(Object.keys(maps) as (keyof typeof maps)[])(
  '%s の岩壁・苔岩・シダ・祭壇が原図の障害マスを占め、浅瀬には波紋が流れる',
  (id) => {
    const original = maps[id];
    const { width, height } = original;
    const tiles = (name: string) => original.layers.find((l) => l.name === name)!.data!;
    const plan = dungeonPlan(id);
    const { walls, ripples, animate } = gorgeStone(plan);
    const occupied = new Set<number>();
    const matrix = new Matrix4();
    let lip = 0;
    for (const part of walls.children) {
      if (!(part instanceof InstancedMesh)) continue;
      expect(part.geometry.hasAttribute('color')).toBe(true);
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, matrix);
        const x = matrix.elements[12],
          z = matrix.elements[14];
        if (z === plan.boss.z + 1 && x === plan.boss.x && plan.wall(x, z)) {
          lip = Math.max(lip, matrix.elements[13] + matrix.elements[5]);
        }
        if (Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < width && z < height)
          occupied.add(z * width + x);
      }
    }
    if (plan.wall(plan.boss.x, plan.boss.z + 1)) expect(lip).toBeGreaterThan(0);
    expect(lip).toBeLessThan(0.7);
    expect(occupied).toEqual(new Set(tiles('collision').flatMap((v, i) => (v ? [i] : []))));
    const water = new Set<number>();
    for (let i = 0; i < ripples.count; i++) {
      ripples.getMatrixAt(i, matrix);
      water.add(Math.round(matrix.elements[14]) * width + Math.round(matrix.elements[12]));
    }
    expect(water).toEqual(new Set(tiles('background').flatMap((v, i) => (v === 234 ? [i] : []))));
    const start = ripples.position.clone();
    animate(1);
    expect(ripples.position.equals(start)).toBe(false);
  },
);
