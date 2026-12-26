import { Box3, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { kinkiTown, isKinkiTown, awajiStage } from './kinkiTown';
import { areas, regionIds, travelGroup } from './regions';

test('近畿の町は原図の町入口にだけ立て、敷居より手前に張り出さない', () => {
  const ids = regionIds.filter((id) => travelGroup(id) === 'kinki');
  const profiles = new Set<string>();
  for (const id of ids) {
    const objects = areas[id].map.layers.find((l) => l.name === 'objects')!.objects!;
    expect(isKinkiTown(id), id).toBe(objects.some((o) => o.name === 'to_town'));
    if (!isKinkiTown(id)) continue;
    const house = kinkiTown(id);
    const bounds = new Box3().setFromObject(house);
    const size = bounds.getSize(new Vector3());
    expect(bounds.min.y, id).toBeCloseTo(0);
    expect(bounds.max.z, id).toBeLessThan(0.96);
    expect(size.x, id).toBeLessThan(2.3);
    expect(size.y, id).toBeGreaterThan(1.05);
    profiles.add(
      size
        .toArray()
        .map((n) => n.toFixed(2))
        .join(','),
    );
  }
  expect(profiles.size).toBe(6);
});

test('淡路人形浄瑠璃の小舞台は目印のマスに収まる', () => {
  const bounds = new Box3().setFromObject(awajiStage());
  expect(bounds.min.y).toBeCloseTo(0);
  expect(bounds.max.x - bounds.min.x).toBeLessThan(1);
  expect(bounds.max.z).toBeLessThan(0.45);
});
