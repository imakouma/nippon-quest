import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import miyagi from '../../maps/miyagi-field.json';
import yamagata from '../../maps/yamagata-field.json';
import fukushima from '../../maps/fukushima-field.json';
import { ouSouthModel } from './ouSouth';

test('南東北の名所190件は全て四方から見える立体で、地域外のIDには反応しない', () => {
  const ids = [miyagi, yamagata, fukushima].flatMap((map) =>
    map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name),
  );
  expect(new Set(ids).size).toBe(190);
  for (const id of ids) {
    const model = ouSouthModel(id);
    expect(model, id).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model!.traverse((child) => {
      if (child instanceof Mesh) depths.add(Math.round(child.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, id).toBeGreaterThan(2);
  }
  for (const id of ['aomori-aspam', 'miyagi-unknown', 'yamagata-date-statue', 'fukushima-constructor']) {
    expect(ouSouthModel(id)).toBeUndefined();
  }
});
