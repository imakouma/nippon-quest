import { Box3, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { chubuTown, isChubuTown } from './chubuTown';
import { regionIds, travelGroup } from './regions';

test('中部10県の町は入口の敷居から北に延び、原図の到着マスにかからない', () => {
  const towns = regionIds.filter(isChubuTown);
  expect(towns).toEqual(regionIds.filter((id) => travelGroup(id) === 'chubu' && !id.endsWith('-enclave')));
  for (const id of towns) {
    const house = chubuTown(id);
    const box = new Box3().setFromObject(house);
    const size = box.getSize(new Vector3());
    expect(size.x, id).toBeLessThan(2.35);
    expect(size.y, id).toBeGreaterThan(1.1);
    expect(box.max.z, id).toBeLessThan(1);
    expect(box.min.y, id).toBeCloseTo(0);
  }
});
