import { Box3, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { areas, regionIds, travelGroup } from './regions';
import { isWestTown, westTown } from './westTown';

test('西日本の原図の町にだけ入口を置き、南側の敷居を入口のマスに合わせる', () => {
  const shapes = new Set<string>();
  let count = 0;
  for (const id of regionIds) {
    const west = ['chugoku', 'shikoku', 'kyushu'].includes(travelGroup(id));
    const objects = areas[id].map.layers.find((l) => l.name === 'objects')!.objects!;
    expect(isWestTown(id), id).toBe(west && objects.some((o) => o.name === 'to_town'));
    if (!isWestTown(id)) continue;
    count++;
    const m = westTown(id);
    m.position.z = -0.79;
    const bounds = new Box3().setFromObject(m);
    const span = bounds.getSize(new Vector3());
    expect(bounds.min.y, id).toBeCloseTo(0);
    expect(bounds.max.z, id).toBeLessThan(0.17);
    expect(span.x, id).toBeLessThan(2.3);
    expect(span.y, id).toBeGreaterThan(1.05);
    const step = new Box3().setFromObject(m.getObjectByName('threshold')!);
    expect(step.max.z, id).toBeCloseTo(0, 2);
    expect(step.getCenter(new Vector3()).x, id).toBeCloseTo(0);
    shapes.add(
      span
        .toArray()
        .map((n) => n.toFixed(2))
        .join(','),
    );
  }
  expect(count).toBe(17);
  expect(shapes.size).toBe(17);
  for (const id of ['constructor', 'toString', 'kyushu', '']) expect(isWestTown(id)).toBe(false);
});
test('町の店に合わせて看板や屋根、陳列品を作り分ける', () => {
  for (const [id, detail] of [
    ['tottori', 'pear'],
    ['shimane', 'clam'],
    ['okayama', 'peach'],
    ['hiroshima', 'griddle'],
    ['yamaguchi', 'puffer'],
    ['tokushima', 'indigo'],
    ['kagawa', 'udon'],
    ['ehime', 'orange'],
    ['kochi', 'yuzu'],
    ['fukuoka', 'cart'],
    ['saga', 'porcelain'],
    ['nagasaki', 'castella'],
    ['kumamoto', 'lotus'],
    ['oita', 'kabosu'],
    ['miyazaki', 'bow'],
    ['kagoshima', 'karukan'],
    ['okinawa', 'shisa'],
  ] as const)
    expect(westTown(id).getObjectByName(detail), id).toBeDefined();
});
