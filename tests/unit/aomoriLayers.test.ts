import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { walkTowns } from '../../src/shared/walkTowns';
import { AomoriLayers } from '../../src/scenes/overworld/aomoriLayers';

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
      exit.y / map.tileheight + (kind === 'field' ? 2 : -3),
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
