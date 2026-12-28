import { InstancedMesh } from 'three';
import { expect, test } from 'vitest';
import { limestoneStone } from './limestone';
import gunma from '../../../maps/gunma-dungeon.json';
import saitama from '../../../maps/saitama-dungeon.json';
import tokyo from '../../../maps/tokyo-dungeon.json';
import gifu from '../../../maps/gifu-dungeon.json';
import shiga from '../../../maps/shiga-dungeon.json';
import nara from '../../../maps/nara-dungeon.json';
import okayama from '../../../maps/okayama-dungeon.json';
import yamaguchi from '../../../maps/yamaguchi-dungeon.json';
import kochi from '../../../maps/kochi-dungeon.json';
import fukuoka from '../../../maps/fukuoka-dungeon.json';
import okinawa from '../../../maps/okinawa-dungeon.json';
import { dungeonPlan } from './plan';

const maps = { gunma, saitama, tokyo, gifu, shiga, nara, okayama, yamaguchi, kochi, fukuoka, okinawa };
for (const id of Object.keys(maps) as (keyof typeof maps)[]) {
  const original = maps[id];
  test(id + ' の鍾乳石・岩・祭壇・壁と水紋が本編の配置に一致する', () => {
    const plan = dungeonPlan(id);
    const { walls, torches, ripples, animate } = limestoneStone(plan);
    const { width, height } = original;
    const tiles = (name: string) => original.layers.find((l) => l.name === name)!.data!;
    const occupied = new Set<number>();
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
    expect(occupied).toEqual(new Set(tiles('collision').flatMap((gid, i) => (gid ? [i] : []))));
    expect(torches.map((p) => p.z * width + p.x)).toEqual(
      tiles('decor').flatMap((gid, i) => (gid === 54 ? [i] : [])),
    );
    animate(0.25);
    const wet = tiles('background').flatMap((gid, i) => (gid === 222 ? [i] : []));
    expect(ripples.count).toBe(wet.length);
    const matrix = ripples.instanceMatrix.array;
    expect(wet.map((_, i) => matrix[i * 16 + 12]! + matrix[i * 16 + 14]! * width)).toEqual(wet);
  });
}
