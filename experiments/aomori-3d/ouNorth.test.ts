import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import iwate from '../../assets/field-objects/iwate/landmarks.json';
import akita from '../../assets/field-objects/akita/landmarks.json';
import { ouNorthModel } from './ouNorth';

test('岩手と秋田の全名所が奥行きと高さを持つ模型になる', () => {
  const ids = [...Object.keys(iwate.frames), ...Object.keys(akita.frames)];
  expect(new Set(ids).size).toBe(140);
  for (const id of ids) {
    const model = ouNorthModel(id);
    expect(model, id).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, id).toBeGreaterThan(2);
  }
  for (const id of ['aomori-aspam', 'akita-unlisted', 'constructor', '__proto__'])
    expect(ouNorthModel(id)).toBeUndefined();
});
