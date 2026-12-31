import { Box3, Scene } from 'three';
import { expect, test, vi } from 'vitest';
import town from '../../maps/aomori-town.json';
import { buildBuildings, bindSignStars } from '../../experiments/aomori-3d/buildings';
import { createField } from '../../experiments/aomori-3d/fieldModel';
import { mountFieldSigns } from '../../experiments/aomori-3d/fieldSigns';
import { Scenery } from '../../experiments/aomori-3d/scenery';

test('every story board stands at the elevation of its field or town tile', () => {
  const field = createField('aomori');
  const townObjects = town.layers.find((layer) => layer.name === 'objects')!.objects!;
  for (const [objects, size, height] of [
    [field.objects, field.tileSize, field.height],
    [townObjects, town.tilewidth, () => 0],
  ] as const) {
    const scene = new Scene();
    const signs = mountFieldSigns(scene, height, false, vi.fn());
    const boards = objects.filter((object) => object.name.startsWith('story.'));
    expect(boards.length).toBeGreaterThan(0);
    for (const board of boards) signs.show(board.x / size, board.y / size, 'fld.sign');
    signs.finish(0);
    expect(scene.children).toHaveLength(boards.length);
    boards.forEach((board, i) => {
      const box = new Box3().setFromObject(scene.children[i]!);
      expect(box.min.y, board.name).toBeCloseTo(height(board.x / size, board.y / size));
    });
  }
});

test('story boards stand on their tile, keep vegetation clear and follow story visibility', () => {
  const scene = new Scene();
  const source = createField('aomori');
  const objects = source.objects.filter((o) => o.name.startsWith('story.'));
  const props = new Scenery();
  const footprints = buildBuildings(props, { ...source, objects }, [], true);
  expect(footprints).toHaveLength(objects.length);
  expect(props.bounds().isEmpty()).toBe(true);
  const refresh = vi.fn();
  const signs = mountFieldSigns(scene, () => 0.7, false, refresh);
  signs.show(22, 97, 'fld.sign');
  signs.finish(0);
  expect(scene.children).toHaveLength(1);
  const board = scene.children[0]!;
  expect(board.visible).toBe(true);
  const bounds = new Box3().setFromObject(board);
  expect(bounds.min.y).toBeCloseTo(0.7);
  expect(bounds.max.y).toBeGreaterThan(1.7);
  expect(bounds.min.z).toBeGreaterThan(96.5);
  expect(bounds.max.z).toBeLessThan(97.5);
  signs.show(22, 97, 'fld.sign');
  signs.finish(1);
  expect(refresh).toHaveBeenCalledTimes(1);
  signs.finish(2);
  expect(board.visible).toBe(false);
  signs.show(22, 97, 'fld.sign');
  signs.finish(3);
  expect(scene.children).toEqual([board]);
  expect(board.visible).toBe(true);
});

test('a static sign gets one raised alert when pending and none when complete', () => {
  const scene = new Scene();
  const source = createField('aomori');
  const props = new Scenery();
  buildBuildings(props, { ...source, objects: source.objects.filter((o) => o.name === 'ev_ringoen') });
  scene.add(props.finish());
  const signs = mountFieldSigns(scene, source.height, false, vi.fn());
  signs.show(41, 87, 'fld.sign.todo');
  signs.show(41, 86.5, 'fld.sign.mark');
  signs.finish(0);
  expect(scene.children).toHaveLength(2);
  const alert = scene.children[1]!;
  expect(alert.visible).toBe(true);
  expect(new Box3().setFromObject(alert).min.y).toBeGreaterThan(source.height(41, 87) + 1.1);
  signs.show(41, 87, 'fld.sign.done');
  signs.finish(500);
  expect(alert.visible).toBe(false);
});

test('the Osorezan stele and island models have raised stars, not a second post', () => {
  const scene = new Scene();
  const signs = mountFieldSigns(scene, () => 0, true, vi.fn());
  signs.show(32, 20, 'fld.sign');
  signs.finish(0);
  expect(new Box3().setFromObject(scene).min.y).toBeGreaterThan(1.18);
  for (const id of ['hyogo-enclave', 'kumamoto-enclave'] as const) {
    const source = createField(id);
    const props = new Scenery();
    const objects = source.objects.filter((o) =>
      ['lm_awaji-ningyo', 'lm_sakitsu', 'lm_amakusa-iruka'].includes(o.name),
    );
    expect(objects.length).toBe(id === 'hyogo-enclave' ? 1 : 2);
    buildBuildings(props, { ...source, objects });
    const sync = bindSignStars(props.finish());
    for (const o of objects)
      expect(sync(o.x / source.tileSize, o.y / source.tileSize, 'fld.sign.done')).toBe(true);
  }
});
