import { InstancedMesh } from 'three';
import { expect, test } from 'vitest';
import tochigi from '../../../maps/tochigi-dungeon.json';
import chiba from '../../../maps/chiba-dungeon.json';
import ishikawa from '../../../maps/ishikawa-dungeon.json';
import hyogo from '../../../maps/hyogo-dungeon.json';
import shimane from '../../../maps/shimane-dungeon.json';
import ehime from '../../../maps/ehime-dungeon.json';
import { dungeonPlan } from './plan';
import { quarryStructure } from './quarry';

const maps = { tochigi, chiba, ishikawa, hyogo, shimane, ehime };
test.each(Object.keys(maps) as (keyof typeof maps)[])(
  '%s の石壁・坑木・トロッコ・鉱石・線路・松明は原図の位置にある',
  (id) => {
    const { solid, tracks, torches } = quarryStructure(dungeonPlan(id));
    const { width, height, layers } = maps[id];
    const tiles = (name: string) => layers.find((layer) => layer.name === name)!.data!;
    const cells = (group: typeof solid) => {
      const result = new Set<number>();
      for (const part of group.children) {
        if (!(part instanceof InstancedMesh)) continue;
        const m = part.instanceMatrix.array;
        for (let i = 0; i < m.length; i += 16) {
          const x = m[i + 12]!,
            z = m[i + 14]!;
          if (Number.isInteger(x) && Number.isInteger(z) && x >= 0 && x < width && z >= 0 && z < height)
            result.add(z * width + x);
        }
      }
      return result;
    };
    expect(cells(solid)).toEqual(new Set(tiles('collision').flatMap((v, i) => (v ? [i] : []))));
    expect(cells(tracks)).toEqual(new Set(tiles('background').flatMap((v, i) => (v === 226 ? [i] : []))));
    expect(torches.map(({ x, z }) => z * width + x)).toEqual(
      tiles('decor').flatMap((v, i) => (v === 54 ? [i] : [])),
    );
  },
);

test('鋸山の宝箱と左右の立ち位置の手前では石の段を低くする', () => {
  const plan = dungeonPlan('chiba');
  const { solid } = quarryStructure(plan);
  const chest = plan.chests.find((c) => c.id === 'chest_chiba_treasure')!;
  const heights = [0, 0, 0];
  for (const part of solid.children) {
    if (!(part instanceof InstancedMesh)) continue;
    const m = part.instanceMatrix.array;
    for (let i = 0; i < m.length; i += 16) {
      const row = Math.round(m[i + 14]!) - chest.z - 1;
      if (row >= 0 && row < heights.length && Math.abs(m[i + 12]! - chest.x) < 1.5)
        heights[row] = Math.max(heights[row]!, m[i + 13]! + m[i + 5]! * 0.5);
    }
  }
  expect(heights[0]).toBeLessThan(0.53);
  expect(heights[1]).toBeLessThan(1.17);
  expect(heights[2]).toBeGreaterThan(heights[1]!);
});
