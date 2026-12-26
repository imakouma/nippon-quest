import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import tottori from '../../maps/tottori-field.json';
import shimane from '../../maps/shimane-field.json';
import oki from '../../maps/shimane-enclave.json';
import okayama from '../../maps/okayama-field.json';
import hiroshima from '../../maps/hiroshima-field.json';
import yamaguchi from '../../maps/yamaguchi-field.json';
import tottoriAtlas from '../../assets/field-objects/tottori/landmarks.json';
import shimaneAtlas from '../../assets/field-objects/shimane/landmarks.json';
import okayamaAtlas from '../../assets/field-objects/okayama/landmarks.json';
import hiroshimaAtlas from '../../assets/field-objects/hiroshima/landmarks.json';
import yamaguchiAtlas from '../../assets/field-objects/yamaguchi/landmarks.json';
import { chugokuModel } from './chugoku';

test.each([
  [[tottori], tottoriAtlas],
  [[shimane, oki], shimaneAtlas],
  [[okayama], okayamaAtlas],
  [[hiroshima], hiroshimaAtlas],
  [[yamaguchi], yamaguchiAtlas],
] as const)('山陰・山陽の原図と台帳の全マーカーを立体化する (%#)', (maps, atlas) => {
  const ids = maps.flatMap((map) =>
    map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name),
  );
  expect(ids).toHaveLength(60);
  expect(ids.sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const id of ids) {
    const model = chugokuModel(id)!;
    expect(model, id).toBeDefined();
    expect(model.scale.toArray(), id).toEqual([1, 1, 1]);
    const size = new Box3().setFromObject(model).getSize(new Vector3());
    expect(size.x, id).toBeGreaterThan(0);
    expect(size.y / size.x, id).toBeGreaterThan(0.08);
    expect(size.z / size.x, id).toBeGreaterThan(0.13);
    const depth = new Set<number>();
    model.traverse((item) => {
      if (item instanceof Mesh) depth.add(Math.round(item.matrixWorld.elements[14]! * 100));
    });
    expect(depth.size, id).toBeGreaterThan(2);
  }
  for (const district of new Set(ids.map((key) => key.slice(0, -3)))) {
    const outside = ids.filter((key) => key.startsWith(district + '-')).length + 1;
    expect(chugokuModel(district + '-' + outside)).toBeUndefined();
  }
});
test('鳥取の風紋、出雲の大しめ縄、隠岐の岩、城の重数を描き分ける', () => {
  expect(chugokuModel('tottori-east-01')!.getObjectByName('dune')).toBeDefined();
  expect(chugokuModel('shimane-izumo-11')!.getObjectByName('shimenawa')).toBeDefined();
  expect(chugokuModel('shimane-oki-01')!.getObjectByName('candle')).toBeDefined();
  expect(chugokuModel('shimane-izumo-01')!.getObjectsByProperty('name', 'keep-roof')).toHaveLength(4);
  expect(chugokuModel('okayama-bizen-01')!.getObjectsByProperty('name', 'keep-roof')).toHaveLength(3);
});
test('広島のドームの鉄骨、厳島の控え柱、錦帯橋の五連を描く', () => {
  expect(chugokuModel('hiroshima-hiroshima-miyajima-01')!.getObjectByName('dome-cage')).toBeDefined();
  expect(
    chugokuModel('hiroshima-hiroshima-miyajima-08')!.getObjectsByProperty('name', 'outrigger'),
  ).toHaveLength(4);
  expect(chugokuModel('yamaguchi-east-01')!.getObjectsByProperty('name', 'span')).toHaveLength(5);
  for (const other of ['constructor', '__proto__', 'shimane-oki-1', 'tottori-east-00', 'osaka-01'])
    expect(chugokuModel(other)).toBeUndefined();
});
