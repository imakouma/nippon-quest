import { expect, it } from 'vitest';
import town from '../../maps/aomori-town.json';

it('広場と大通りの何もない石畳には、移転前の交換所の柱を含めて壁が残らない', () => {
  const tiles = town.layers.find((layer) => layer.name === 'background')!.data!;
  const decor = town.layers.find((layer) => layer.name === 'decor')!.data!;
  const collision = town.layers.find((layer) => layer.name === 'collision')!.data!;
  const blockedPaving = tiles.flatMap((tile, i) =>
    (tile === 5 || tile === 15) && !decor[i] && collision[i]
      ? [[i % town.width, Math.floor(i / town.width)]]
      : [],
  );
  expect(blockedPaving).toEqual([]);
  for (const x of [20, 31]) expect(collision[14 * town.width + x]).toBe(3); // 広場にある2つの屋台
});
