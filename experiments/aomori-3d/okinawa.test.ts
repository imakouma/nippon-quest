import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import field from '../../maps/okinawa-field.json';
import islands from '../../maps/okinawa-enclave.json';
import atlas from '../../assets/field-objects/okinawa/landmarks.json';
import { okinawaModel } from './okinawa';

test('沖縄の本島側62地点と離島側40地点が台帳と一致し、全地点に奥行きがある', () => {
  const ids = [field, islands].map((map) =>
    map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name),
  );
  expect(ids.map((group) => group.length)).toEqual([62, 40]);
  expect(ids.flat().sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const id of ids.flat()) {
    const model = okinawaModel(id)!;
    expect(model, id).toBeDefined();
    expect(model.scale.toArray(), id).toEqual([1, 1, 1]);
    const size = new Box3().setFromObject(model).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depths = new Set<number>();
    model.traverse((o) => {
      if (o instanceof Mesh) depths.add(Math.round(o.matrixWorld.elements[14]! * 100));
    });
    expect(depths.size, id).toBeGreaterThan(2);
  }
  for (const key of [
    'constructor',
    'okinawa-naha-00',
    'okinawa-naha-1',
    'okinawa-yaeyama-11',
    'okinawa-outlying-islands-13',
    'tokushima-east-01',
  ]) {
    expect(okinawaModel(key)).toBeUndefined();
  }
});

test('首里の門・石畳、沖縄の動植物、島の集落と海上の橋を原図の地点で区別する', () => {
  for (const [key, part] of [
    ['okinawa-naha-01', 'plaque'],
    ['okinawa-naha-02', 'arch'],
    ['okinawa-naha-05', 'paving'],
    ['okinawa-nago-motobu-01', 'whale-shark'],
    ['okinawa-nago-motobu-04', 'fukugi'],
    ['okinawa-yanbaru-03', 'rail-bill'],
    ['okinawa-yaeyama-07', 'aerial-root'],
    ['okinawa-yaeyama-04', 'red-ridge'],
    ['okinawa-miyako-03', 'bridge-pier'],
    ['okinawa-outlying-islands-02', 'sea-arch'],
    ['okinawa-kume-02', 'basalt'],
  ] as const)
    expect(okinawaModel(key)?.getObjectByName(part), key).toBeDefined();
});
