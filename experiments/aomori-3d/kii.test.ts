import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import nara from '../../maps/nara-field.json';
import wakayama from '../../maps/wakayama-field.json';
import naraAtlas from '../../assets/field-objects/nara/landmarks.json';
import wakayamaAtlas from '../../assets/field-objects/wakayama/landmarks.json';
import { kiiModel } from './kii';

test.each([
  [nara, naraAtlas],
  [wakayama, wakayamaAtlas],
] as const)('大和と紀伊の全名所を原図・台帳に従い立体で描く (%#)', (map, atlas) => {
  const ids = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name);
  expect(ids).toHaveLength(60);
  expect(ids.slice().sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const district of new Set(ids.map((id) => id.slice(0, -3)))) {
    const outside = ids.filter((id) => id.startsWith(district + '-')).length + 1;
    expect(kiiModel(district + '-' + outside), district).toBeUndefined();
  }
  for (const id of ids) {
    const model = kiiModel(id)!;
    expect(model, id).toBeDefined();
    expect(model.scale.toArray(), id).toEqual([1, 1, 1]);
    const size = new Box3().setFromObject(model).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depth = new Set<number>();
    model.traverse((child) => {
      if (child instanceof Mesh) depth.add(Math.round(child.matrixWorld.elements[14]! * 100));
    });
    expect(depth.size, id).toBeGreaterThan(2);
  }
});
test('法隆寺・談山神社・青岸渡寺の層数を原図の名所ごとに区別する', () => {
  for (const [id, count] of [
    ['nara-ikaruga-01', 5],
    ['nara-asuka-uda-04', 13],
    ['wakayama-kumano-06', 3],
  ] as const) {
    expect(kiiModel(id)?.getObjectsByProperty('name', 'tier'), id).toHaveLength(count);
  }
});
test('若草山の鹿、大仏殿の鴟尾、和歌山の連立天守、那智の滝を各地点に置く', () => {
  for (const [key, detail] of [
    ['nara-nara-city-13', 'deer'],
    ['nara-nara-city-01', 'shibi'],
    ['wakayama-wakayama-city-01', 'annex'],
    ['wakayama-kumano-07', 'waterfall'],
  ] as const)
    expect(kiiModel(key)?.getObjectByName(detail), key).toBeDefined();
  for (const key of [
    'constructor',
    'nara-ikaruga-00',
    'nara-asuka-uda-16',
    'nara-yoshino-5',
    'wakayama-kumano-13',
    'kyoto-kyoto-city-01',
  ])
    expect(kiiModel(key), key).toBeUndefined();
});
