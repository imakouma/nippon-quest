import { test, expect } from 'vitest';
import { InstancedMesh } from 'three';
import ehime from '../../../maps/ehime-secret.json';
import nagasaki from '../../../maps/nagasaki-secret.json';
import fukui from '../../../maps/fukui-dungeon.json';
import shizuoka from '../../../maps/shizuoka-dungeon.json';
import tottori from '../../../maps/tottori-dungeon.json';
import saga from '../../../maps/saga-dungeon.json';
import oita from '../../../maps/oita-dungeon.json';
import yamanashi from '../../../maps/yamanashi-dungeon.json';
import akita from '../../../maps/akita-dungeon.json';
import miyagi from '../../../maps/miyagi-dungeon.json';
import yamagata from '../../../maps/yamagata-dungeon.json';
import { dungeonPlan } from './plan';
import { cavernStone } from './cavern';

for (const [id, original] of [
  ['ehime', ehime],
  ['nagasaki', nagasaki],
  ['fukui', fukui],
  ['shizuoka', shizuoka],
  ['tottori', tottori],
  ['saga', saga],
  ['oita', oita],
  ['yamanashi', yamanashi],
  ['akita', akita],
  ['miyagi', miyagi],
  ['yamagata', yamagata],
] as const) {
  test(id + ' の壁と水たまり・岩・貝・結晶・祭壇は本編の障害マスだけを占める', () => {
    const plan = dungeonPlan(id, id === 'ehime' || id === 'nagasaki');
    const { walls, torches } = cavernStone(plan);
    const occupied = new Set<number>();
    const { width, height } = original;
    for (const part of walls.children) {
      if (!(part instanceof InstancedMesh)) continue;
      expect(part.geometry.hasAttribute('color')).toBe(true);
      const transforms = part.instanceMatrix.array;
      for (let i = 0; i < transforms.length; i += 16) {
        const x = transforms[i + 12]!,
          z = transforms[i + 14]!;
        if (Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < width && z < height)
          occupied.add(z * width + x);
      }
    }
    const tiles = (name: string) => original.layers.find((l) => l.name === name)!.data!;
    expect(occupied).toEqual(new Set(tiles('collision').flatMap((n, i) => (n ? [i] : []))));
    expect(torches.map((p) => p.z * width + p.x)).toEqual(
      tiles('decor').flatMap((n, i) => (n === 54 ? [i] : [])),
    );
  });
}

test('海食洞と氷穴には湖の壁を流用せず、それぞれの岩肌の色を使う', () => {
  const ids = [
    'akita',
    'miyagi',
    'yamagata',
    'fukui',
    'shizuoka',
    'tottori',
    'saga',
    'oita',
    'yamanashi',
  ] as const;
  const colors = ids.map((id) => {
    const { walls } = cavernStone(dungeonPlan(id));
    const first = walls.children[0] as InstancedMesh;
    return first.instanceColor!.array.slice(0, 3).join(',');
  });
  expect(new Set(colors).size).toBe(ids.length);
});
