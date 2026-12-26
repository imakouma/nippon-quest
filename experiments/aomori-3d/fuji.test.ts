import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import nagano from '../../maps/nagano-field.json';
import yamanashi from '../../maps/yamanashi-field.json';
import shizuoka from '../../maps/shizuoka-field.json';
import { fujiModel } from './fuji';

test.each([nagano, yamanashi, shizuoka])('原図の全名所が奥行きのある組み立て模型になる (%#)', (map) => {
  const ids = map.layers.find((layer) => layer.name === 'real-world-landmarks')!.objects!.map((o) => o.name);
  expect(new Set(ids).size).toBe(60);
  for (const id of ids) {
    const group = fujiModel(id);
    expect(group, id).toBeDefined();
    const size = new Box3().setFromObject(group!).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    group!.traverse((part) => {
      if (part instanceof Mesh) depths.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, id).toBeGreaterThan(2);
  }
});

test('河口湖側と水ヶ塚側は共通の雪線と別々の麓を持つ', () => {
  const lake = fujiModel('yamanashi-fuji-five-01')!;
  const south = fujiModel('shizuoka-fuji-01')!;
  expect(lake.getObjectByName('snow')).toBeInstanceOf(Mesh);
  expect(south.getObjectByName('snow')).toBeInstanceOf(Mesh);
  expect(lake.getObjectByName('lake')).toBeDefined();
  expect(south.getObjectByName('hoei')).toBeDefined();
  expect(lake.getObjectByName('hoei')).toBeUndefined();
  expect(south.getObjectByName('lake')).toBeUndefined();
});

test('各出発地点の寺社・城郭のシルエットを造り分け、未登録番号は描画しない', () => {
  for (const district of ['nagano-hokushin', 'yamanashi-kofu', 'shizuoka-central']) {
    const shapes = [1, 2, 3, 4, 5].map((n) => {
      const group = fujiModel(district + '-0' + n)!;
      return new Box3()
        .setFromObject(group)
        .getSize(new Vector3())
        .toArray()
        .map((x) => x.toFixed(2))
        .join(',');
    });
    expect(new Set(shapes).size, district).toBe(shapes.length);
  }
  for (const key of [
    'nagano-ina-00',
    'nagano-alps-11',
    'yamanashi-kofu-1',
    'shizuoka-izu-16',
    'tokyo-bay-02',
    'constructor',
  ])
    expect(fujiModel(key)).toBeUndefined();
});
