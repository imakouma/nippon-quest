import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import gunma from '../../maps/gunma-field.json';
import ibaraki from '../../maps/ibaraki-field.json';
import tochigi from '../../maps/tochigi-field.json';
import { kantoNorthModel } from './kantoNorth';

test.each([ibaraki, tochigi, gunma])('北関東の原図の全名所に奥行きと立体の部材がある (%#)', (map) => {
  const marks = map.layers.find((layer) => layer.name === 'real-world-landmarks')!.objects!;
  expect(new Set(marks.map((mark) => mark.name)).size).toBe(60);
  for (const { name } of marks) {
    const model = kantoNorthModel(name);
    expect(model, name).toBeDefined();
    const size = new Box3().setFromObject(model!).getSize(new Vector3());
    expect(size.x, name).toBeGreaterThan(0);
    expect(size.y / size.x, name).toBeGreaterThan(0.08);
    expect(size.z / size.x, name).toBeGreaterThan(0.13);
    const depths = new Set<number>();
    model!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, name).toBeGreaterThan(2);
  }
});

test('県・地区・番号のいずれかが原図にない場合は描画しない', () => {
  for (const id of [
    'ibaraki-south-13',
    'tokyo-east-01',
    'gunma-north-01',
    'tochigi-nikko-1',
    'constructor',
  ]) {
    expect(kantoNorthModel(id), id).toBeUndefined();
  }
});
