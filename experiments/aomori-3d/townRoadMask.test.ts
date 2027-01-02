import { expect, it } from 'vitest';
import { walkTowns } from '../../src/shared/walkTowns';
import { townMaps } from './interior/towns';
import { townRoadMask } from './townRoadMask';

it('札幌の工房・とこやの前は手前の屋根よりも3列の道路を優先する', () => {
  const mask = townRoadMask('hokkaido');
  const at = (x: number, z: number) => mask.image.data[z * mask.image.width + x];
  for (const [x, z] of [
    [30, 30],
    [39, 18],
  ] as const) {
    expect([at(x, z), at(x, z + 1), at(x, z + 2)]).toEqual([255, 255, 255]);
    expect(at(x, z - 2)).toBe(0);
    expect(at(x, z + 3)).toBe(0);
  }
  expect(mask.image.data.filter(Boolean)).toHaveLength(924);
  mask.dispose();
});

it('全国の道路と横断歩道を原図に合わせて保護し、建物・敷地は残す', () => {
  for (const id of walkTowns) {
    const map = townMaps[id];
    const mask = townRoadMask(id);
    expect([mask.image.width, mask.image.height]).toEqual([map.width, map.height]);
    const bg = map.layers.find((l) => l.name === 'background')!.data!;
    const mismatch = bg.findIndex(
      (tile, i) => [5, 15, 164, 165, 302, 303, 304].includes(tile) !== Boolean(mask.image.data[i]),
    );
    expect(mismatch, id).toBe(-1);
    mask.dispose();
  }
});
