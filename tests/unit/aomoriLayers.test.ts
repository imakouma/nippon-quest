import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { walkTowns } from '../../src/shared/walkTowns';
import { AomoriLayers, primeAdjacentMaps } from '../../src/scenes/overworld/aomoriLayers';

const field = 'aomori-field';
const town = 'aomori-town';

function setup() {
  const started: string[] = [];
  function* build(map: string) {
    started.push(map);
    yield;
    yield;
    return { map, disposeScene: vi.fn() };
  }
  const layers = new AomoriLayers<{ map: string; disposeScene(): void }>();
  return { layers, started, build };
}

it.each(walkTowns)('%s の両側で実際の出入口付近から相手の地形だけを準備する', (id) => {
  for (const kind of ['field', 'town']) {
    const key = id + '-' + kind;
    const target = id + (kind === 'field' ? '-town' : '-field');
    const map = JSON.parse(readFileSync(new URL('../../maps/' + key + '.json', import.meta.url), 'utf8'));
    const points = map.layers.flatMap((layer: { objects?: unknown[] }) => layer.objects ?? []);
    const exit = points.find(
      (o: { type: string; name: string }) =>
        o.type === 'transition' && o.name === (kind === 'field' ? 'to_town' : 'to_field'),
    );
    expect(exit.properties).toContainEqual(expect.objectContaining({ name: 'targetMap', value: target }));
    const { layers, started, build } = setup();
    layers.open(key, build);
    layers.approach(
      key,
      exit.x / map.tilewidth,
      exit.y / map.tileheight + (kind === 'field' ? 1 : -3),
      build,
      0,
    );
    expect(started).toEqual([key, target]);
    expect(layers.open(target, build).map).toBe(target);
    expect(started).toEqual([key, target]);
  }
});

it('入口で始めた準備の途中に入場したら残りだけを仕上げる', () => {
  const { layers, started, build } = setup();
  layers.open(field, build);
  layers.approach(field, 61, 69, build, 0);
  expect(started).toEqual([field, town]);
  expect(layers.open(town, build).map).toBe(town);
  expect(started).toEqual([field, town]);
});

it('駅や県境では町の準備を始めず、入口につながる階段で始める', () => {
  const { layers, started, build } = setup();
  layers.open(field, build);
  layers.approach(field, 56, 66, build, 6);
  layers.approach(field, 56, 65, build, 6);
  layers.approach(field, 53, 66, build, 6);
  expect(started).toEqual([field]);
  layers.approach(field, 64, 76, build, 6);
  expect(started).toEqual([field, town]);
});

it('町で再開しても出口で青森を準備し、滞在中の2枚を再利用する', () => {
  const { layers, started, build } = setup();
  const first = layers.open(town, build);
  layers.approach(town, 25, 35, build, 10);
  expect(started).toEqual([town, field]);
  const outside = layers.open(field, build);
  layers.approach(field, 61, 69, build, 10);
  expect(layers.open(town, build)).toBe(first);
  expect(layers.open(field, build)).toBe(outside);
  expect(started).toEqual([town, field]);
  layers.dispose();
  expect(first.disposeScene).toHaveBeenCalledOnce();
  expect(outside.disposeScene).toHaveBeenCalledOnce();
});

it('中断した先読みを再利用せず、画面を隠したときも表示中の地形を保つ', () => {
  const { layers, started, build } = setup();
  const current = layers.open(field, build);
  layers.approach(field, 61, 69, build, 0);
  layers.releaseOther(field);
  expect(current.disposeScene).not.toHaveBeenCalled();
  expect(layers.open(town, build).map).toBe(town);
  expect(started).toEqual([field, town, town]);
});

it('先読み失敗時は歩行を止めず、本当に入るとき一度だけやり直す', () => {
  const { layers, started, build } = setup();
  layers.open(field, build);
  const fail = vi.fn(() => {
    throw new Error('failed to prepare');
  });
  layers.approach(field, 61, 69, fail, 6);
  layers.approach(field, 61, 68, fail, 6);
  expect(fail).toHaveBeenCalledOnce();
  expect(layers.open(town, build).map).toBe(town);
  expect(started).toEqual([field, town]);
});

it('離れたら予備だけ解放し、戻ったら準備し直す。他の地図は先読みしない', () => {
  const { layers, started, build } = setup();
  const first = layers.open(field, build);
  layers.approach(field, 85, 95, build, 10);
  layers.approach('iwate-field', 61, 67, build, 10);
  expect(started).toEqual([field]);
  const inside = layers.open(town, build);
  layers.approach(town, 25, 33, build, 10);
  expect(first.disposeScene).not.toHaveBeenCalled();
  layers.approach(town, 25, 10, build, 10);
  expect(first.disposeScene).toHaveBeenCalledOnce();
  expect(inside.disposeScene).not.toHaveBeenCalled();
  layers.approach(town, 25, 36, build, 10);
  expect(layers.open(field, build)).not.toBe(first);
});

it.each(walkTowns)('%s の通常・裏ダンジョンで入口と出口の両端から地形を引き継ぐ', (id) => {
  const field = id + '-field';
  const { layers, started, build } = setup();
  const outdoor = layers.open(field, build);
  for (const kind of ['dungeon', 'secret']) {
    const key = id + '-' + kind;
    for (const [from, target] of [
      [field, key],
      [key, field],
    ] as const) {
      const map = JSON.parse(readFileSync(new URL('../../maps/' + from + '.json', import.meta.url), 'utf8'));
      const points = map.layers.flatMap((l: { objects?: unknown[] }) => l.objects ?? []);
      const exit = points.find(
        (o: { name: string }) => o.name === (from === field ? 'to_' + kind : 'to_field'),
      );
      expect(exit.properties).toContainEqual(expect.objectContaining({ name: 'targetMap', value: target }));
      const x = exit.x / map.tilewidth;
      const y = exit.y / map.tileheight;
      layers.approach(from, x, y, build, 0);
      if (from === field) {
        expect(started.at(-1)).toBe(key);
        const room = layers.open(key, build);
        expect(room.map).toBe(key);
        expect(room.disposeScene).not.toHaveBeenCalled();
      } else {
        expect(layers.open(field, build)).toBe(outdoor);
        const fresh = setup();
        fresh.layers.open(key, fresh.build);
        fresh.layers.approach(key, x + exit.width / map.tilewidth - 1, y - 3, fresh.build, 0);
        expect(fresh.started).toEqual([key, field]);
      }
    }
  }
  expect(started).toEqual([field, id + '-dungeon', id + '-secret']);
});

it('近い入口に切り替えると古い予備だけを解放し、閉じた入口は選ばない', () => {
  const { layers, started, build } = setup();
  const field = 'tochigi-field';
  const first = layers.open(field, build);
  layers.approach(field, 35, 45, build, 0);
  layers.approach(field, 31, 41, build, 10);
  const cave = layers.open('tochigi-dungeon', build);
  expect(started).toEqual([field, 'tochigi-town', 'tochigi-dungeon']);
  expect(layers.open(field, build)).toBe(first);
  layers.approach(field, 35, 45, build, 10);
  expect(cave.disposeScene).toHaveBeenCalledOnce();
  expect(first.disposeScene).not.toHaveBeenCalled();
  layers.approach(field, 31, 41, build, 10, (x, y) => x === 31 && y === 41);
  expect(started).toEqual([field, 'tochigi-town', 'tochigi-dungeon', 'tochigi-town']);
});

it('北海道で町と裏ダンジョンが近くても、閉じている入口は先読みしない', () => {
  const { layers, started, build } = setup();
  const key = 'hokkaido-field';
  layers.open(key, build);
  layers.approach(key, 33, 55, build, 0, (x, y) => x === 33 && y === 56);
  expect(started).toEqual([key, 'hokkaido-town']);
  layers.approach(key, 33, 55, build, 0, () => false);
  expect(started.at(-1)).toBe('hokkaido-secret');
});

it('3D表示と同じ県の原図だけを再利用し、ダンジョンから再開した場合も町を準備する', () => {
  const maps: string[] = [];
  primeAdjacentMaps('hokkaido-field', (key) => maps.push(key));
  expect(maps).toEqual(['hokkaido-town', 'hokkaido-dungeon', 'hokkaido-secret']);
  maps.length = 0;
  primeAdjacentMaps('hokkaido-secret', (key) => maps.push(key));
  expect(maps).toEqual(['hokkaido-town', 'hokkaido-dungeon']);
});
