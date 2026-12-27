import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import miyazaki from '../../maps/miyazaki-field.json';
import kagoshima from '../../maps/kagoshima-field.json';
import islands from '../../maps/kagoshima-enclave.json';
import miyazakiAtlas from '../../assets/field-objects/miyazaki/landmarks.json';
import kagoshimaAtlas from '../../assets/field-objects/kagoshima/landmarks.json';
import { kyushuSouthModel } from './kyushuSouth';

test.each([
  [[miyazaki], miyazakiAtlas, [60]],
  [[kagoshima, islands], kagoshimaAtlas, [47, 23]],
] as const)('南九州の原図・離島・台帳の全名所と立体を一対一で照合する (%#)', (maps, atlas, counts) => {
  const fields = maps.map((map) =>
    map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name),
  );
  expect(fields.map((field) => field.length)).toEqual(counts);
  const names = fields.flat();
  expect(names.sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const id of names) {
    const model = kyushuSouthModel(id)!;
    expect(model, id).toBeDefined();
    const size = new Box3().setFromObject(model).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    const depth = new Set<number>();
    model.traverse((part) => {
      if (part instanceof Mesh) depth.add(Math.round(part.matrixWorld.elements[14]! * 100));
    });
    expect(depth.size, id).toBeGreaterThan(2);
  }
});
test('高千穂峡の滝と青島の地層、鵜戸の岩窟と社殿に専用の造形を使う', () => {
  for (const [id, part] of [
    ['miyazaki-north-02', 'manai'],
    ['miyazaki-central-01', 'washboard'],
    ['miyazaki-south-01', 'cave-shrine'],
    ['miyazaki-south-12', 'horse'],
  ] as const)
    expect(kyushuSouthModel(id)?.getObjectByName(part), id).toBeDefined();
});
test('鹿児島の桜島と離島の杉やロケットを区別し、北薩の離島分の番号も保持する', () => {
  for (const [id, part] of [
    ['kagoshima-chusatsu-01', 'crater'],
    ['kagoshima-taneyaku-02', 'rocket'],
    ['kagoshima-taneyaku-06', 'cedar'],
    ['kagoshima-amami-02', 'prop-root'],
    ['kagoshima-hoksatsu-09', 'napoleon'],
  ] as const)
    expect(kyushuSouthModel(id)?.getObjectByName(part), id).toBeDefined();
  for (const key of [
    'kagoshima-chusatsu-11',
    'miyazaki-central-16',
    'kagoshima-amami-1',
    'okinawa-north-01',
    'constructor',
  ])
    expect(kyushuSouthModel(key)).toBeUndefined();
});
