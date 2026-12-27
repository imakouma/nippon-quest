import { Box3, Mesh, Vector3 } from 'three';
import { expect, test } from 'vitest';
import tokushima from '../../maps/tokushima-field.json';
import kagawa from '../../maps/kagawa-field.json';
import ehime from '../../maps/ehime-field.json';
import kochi from '../../maps/kochi-field.json';
import tokushimaAtlas from '../../assets/field-objects/tokushima/landmarks.json';
import kagawaAtlas from '../../assets/field-objects/kagawa/landmarks.json';
import ehimeAtlas from '../../assets/field-objects/ehime/landmarks.json';
import kochiAtlas from '../../assets/field-objects/kochi/landmarks.json';
import { shikokuModel } from './shikoku';

test.each([
  [tokushima, tokushimaAtlas, 60],
  [kagawa, kagawaAtlas, 60],
  [ehime, ehimeAtlas, 60],
  [kochi, kochiAtlas, 70],
] as const)('四国の原図の全名所に縮尺を適用できる立体がある (%#)', (map, atlas, count) => {
  const ids = map.layers.find((l) => l.name === 'real-world-landmarks')!.objects!.map((o) => o.name);
  expect(ids).toHaveLength(count);
  expect(ids.slice().sort()).toEqual(Object.keys(atlas.frames).sort());
  for (const prefix of new Set(ids.map((id) => id.slice(0, -3)))) {
    const next = ids.filter((id) => id.startsWith(prefix + '-')).length + 1;
    expect(shikokuModel(prefix + '-' + next)).toBeUndefined();
  }
  for (const id of ids) {
    const model = shikokuModel(id)!;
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
});

test('渦潮、かずら橋、栗林公園、道後温泉と桂浜を元の地点に描く', () => {
  for (const [id, part] of [
    ['tokushima-east-01', 'whirlpool'],
    ['tokushima-west-01', 'vine'],
    ['kagawa-takamatsu-01', 'pine'],
    ['kagawa-chusan-07', 'stone-stair'],
    ['kagawa-shodoshima-04', 'sail'],
    ['ehime-chuyo-05', 'shinrokaku'],
    ['ehime-chuyo-01', 'small-keep'],
    ['kochi-kochi-city-07', 'cape'],
    ['kochi-kochi-city-08', 'ryoma'],
  ] as const)
    expect(shikokuModel(id)?.getObjectByName(part), id).toBeDefined();
  for (const id of [
    'constructor',
    'tokushima-east-00',
    'ehime-toyo-2',
    'kochi-niyodo-10 ',
    'nara-ikaruga-01',
  ])
    expect(shikokuModel(id)).toBeUndefined();
});

test('来島海峡の三連吊橋と四万十川の沈下橋の形を分ける', () => {
  const kurushima = shikokuModel('ehime-toyo-04')!;
  expect(kurushima.getObjectsByProperty('name', 'span')).toHaveLength(3);
  for (const [id, piers] of [
    ['01', 8],
    ['02', 6],
    ['03', 5],
  ] as const) {
    const span = shikokuModel('kochi-shimanto-ashizuri-' + id)!;
    expect(span.getObjectsByProperty('name', 'pier')).toHaveLength(piers);
    expect(span.getObjectByName('span')).toBeUndefined();
  }
});
