import { readFileSync } from 'node:fs';
import { InstancedMesh, type Group } from 'three';
import { expect, test } from 'vitest';
import type original from '../../../maps/aomori-secret.json';
import { walkDungeons } from '../../../src/shared/walkDungeons';
import { hallStructure } from './halls';
import { dungeonPlan } from './plan';

function anchors(group: Group, width: number) {
  const cells = new Set<number>();
  for (const part of group.children) {
    if (!(part instanceof InstancedMesh)) continue;
    const m = part.instanceMatrix.array;
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i + 12]!,
        z = m[i + 14]!;
      if (Number.isInteger(x) && Number.isInteger(z)) cells.add(z * width + x);
    }
  }
  return cells;
}

for (const id of walkDungeons) {
  const map: typeof original = JSON.parse(
    readFileSync(new URL('../../../maps/' + id + '-secret.json', import.meta.url), 'utf8'),
  );
  const tiles = (name: string) => map.layers.find((l) => l.name === name)!.data!;
  if (tiles('background').includes(251)) continue; // sea caves
  test(id + ' の裏ステージでは壁・調度品・あかりが原図どおりで通路と宝箱を塞がない', () => {
    const { solid, lit, torches } = hallStructure(dungeonPlan(id, true));
    const blocked = tiles('collision').flatMap((v, i) => (v ? [i] : []));
    const at = (tile: number) => tiles('decor').flatMap((v, i) => (v === tile ? [i] : []));
    expect(anchors(solid, map.width)).toEqual(new Set(blocked));
    expect(torches.map(({ x, z }) => z * map.width + x)).toEqual(at(54));
    if (tiles('background').includes(241)) expect(anchors(lit, map.width)).toEqual(new Set(at(265)));
  });
}
