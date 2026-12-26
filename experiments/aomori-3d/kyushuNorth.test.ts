import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import fukuoka from '../../maps/fukuoka-field.json';
import saga from '../../maps/saga-field.json';
import nagasaki from '../../maps/nagasaki-field.json';
import islands from '../../maps/nagasaki-enclave.json';
import kumamoto from '../../maps/kumamoto-field.json';
import amakusa from '../../maps/kumamoto-enclave.json';
import oita from '../../maps/oita-field.json';
import fukuokaAtlas from '../../assets/field-objects/fukuoka/landmarks.json';
import sagaAtlas from '../../assets/field-objects/saga/landmarks.json';
import nagasakiAtlas from '../../assets/field-objects/nagasaki/landmarks.json';
import kumamotoAtlas from '../../assets/field-objects/kumamoto/landmarks.json';
import oitaAtlas from '../../assets/field-objects/oita/landmarks.json';
import { kyushuNorthModel } from './kyushuNorth';

test.each([
  [[fukuoka], fukuokaAtlas, 60],
  [[saga], sagaAtlas, 60],
  [[nagasaki, islands], nagasakiAtlas, 90],
  [[kumamoto, amakusa], kumamotoAtlas, 60],
  [[oita], oitaAtlas, 60],
] as const)('北・中九州の本土と離島の原図を合わせ、台帳の各地点に立体を置く (%#)', (maps, atlas, count) => {
  const names = maps.flatMap(
    (map) =>
      map.layers.find((layer) => layer.name === 'real-world-landmarks')?.objects?.map((o) => o.name) ?? [],
  );
  expect(names).toHaveLength(count);
  expect(names.sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const id of names) {
    const m = kyushuNorthModel(id)!;
    expect(m, id).toBeDefined();
    expect(m.scale.toArray(), id).toEqual([1, 1, 1]);
    const size = new Box3().setFromObject(m).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const z = new Set<number>();
    m.traverse((part) => {
      if (part instanceof Mesh) z.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(z.size, id).toBeGreaterThan(2);
  }
});

test('北・中九州の名所ごとに固有の輪郭と細部がある', () => {
  for (const [id, detail, count] of [
    ['fukuoka-fukuoka-01', 'mirror', 3],
    ['fukuoka-fukuoka-09', 'plum', 5],
    ['saga-east-01', 'watchPost', 4],
    ['saga-central-08', 'liftTower', 2],
    ['nagasaki-nagasaki-01', 'cross', 1],
    ['nagasaki-nagasaki-03', 'stoneArch', 2],
    ['nagasaki-nagasaki-06', 'veranda', 1],
    ['nagasaki-nagasaki-10', 'ruin', 4],
    ['nagasaki-goto-01', 'cross', 1],
    ['kumamoto-city-01', 'keep', 2],
    ['kumamoto-aso-01', 'crater', 1],
    ['kumamoto-central-01', 'waterJet', 2],
    ['oita-east-03', 'spring', 1],
    ['oita-east-04', 'spring', 1],
    ['oita-central-01', 'lattice', 2],
  ] as const)
    expect(kyushuNorthModel(id)?.getObjectsByProperty('name', detail), id).toHaveLength(count);
  for (const id of [
    'nagasaki-nagasaki-11',
    'saga-east-00',
    'fukuoka-chikugo-1',
    'oita-north-11',
    'miyazaki-city-01',
    'constructor',
  ])
    expect(kyushuNorthModel(id), id).toBeUndefined();
});
