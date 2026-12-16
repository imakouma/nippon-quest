import { expect, test } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import map from '../../maps/hokkaido-field.json';
import { hokkaidoModel } from './hokkaido';

test('北海道の名所は全60件が立体で、他の地域や未登録のIDは扱わない', () => {
  const sites = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!;
  expect(sites).toHaveLength(60);
  for (const { name } of sites) {
    const model = hokkaidoModel(name);
    expect(model, name).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect(
      size.toArray().every((n) => Number.isFinite(n) && n > 0),
      name,
    ).toBe(true);
    const depths = new Set<number>();
    model!.traverse((m) => {
      if (m instanceof Mesh) depths.add(Math.round(m.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, name).toBeGreaterThan(2);
  }
  expect(hokkaidoModel('aomori-sapporo-clock')).toBeUndefined();
  expect(hokkaidoModel('hokkaido-unknown')).toBeUndefined();
});
