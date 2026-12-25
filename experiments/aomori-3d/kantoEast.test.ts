import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import chiba from '../../maps/chiba-field.json';
import saitama from '../../maps/saitama-field.json';
import { kantoEastModel } from './kantoEast';

test('千葉・埼玉の原図にある122か所すべてが、全方向から見える模型を持つ', () => {
  const ids = [chiba, saitama].flatMap((map) =>
    map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name),
  );
  expect(new Set(ids).size).toBe(122);
  const profiles = new Set<string>();
  for (const id of ids) {
    const model = kantoEastModel(id);
    expect(model, id).toBeDefined();
    const bounds = new Box3().setFromObject(model!);
    const size = bounds.getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect.soft(size.z / size.x, id).toBeGreaterThan(0.13);
    expect.soft(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect.soft(depths.size, id).toBeGreaterThan(2);
    if (id.startsWith('chiba-bay-') || id.startsWith('saitama-central-')) {
      profiles.add(
        size
          .toArray()
          .map((n) => n.toFixed(3))
          .join(','),
      );
    }
  }
  expect(profiles.size).toBe(22);
  for (const id of ['chiba-bay-11', 'saitama-central-00', 'saitama-west-2', 'tokyo-bay-01', 'constructor']) {
    expect(kantoEastModel(id)).toBeUndefined();
  }
});
