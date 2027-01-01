import { bridgeGaps, bridgeModel } from '../../src/rendering/hirosakiBridge';
import * as T from 'three';
import { expect, it } from 'vitest';
import { buildStorySet } from '../../src/rendering/storySet';
import { storyShot } from '../../src/rendering/storyShots';
import { volcanicAir } from '../../experiments/aomori-3d/dungeon/mist';
import { dungeonPlan } from '../../experiments/aomori-3d/dungeon/plan';

it('夜祭りは会話の舞台そのものに揺れる提灯と光源を置き、夜明けに取り除く', () => {
  const night = buildStorySet(storyShot('aomori/184/iwate-kodamaru'));
  const lamps = night.root.getObjectByName('festival-lanterns')!;
  const lights = lamps.getObjectsByProperty('type', 'PointLight');
  expect(lights).toHaveLength(2);
  night.animate(0);
  const initial = lights[0]!.parent!.rotation.z;
  night.animate(1);
  expect(lights[0]!.parent!.rotation.z).not.toEqual(initial);
  night.dispose();
  const morning = buildStorySet(storyShot('aomori/90/iwate-kodamaru'));
  expect(morning.root.getObjectByName('festival-lanterns')).toBeUndefined();
  expect(morning.root.getObjectsByProperty('type', 'PointLight')).toHaveLength(0);
  morning.dispose();
});

it.each(['hokkaido', 'aomori', 'kanagawa', 'nagasaki', 'kumamoto', 'kagoshima'] as const)(
  '%s の噴気は奥行きを持ち、時間とともに上昇する',
  (id) => {
    const scene = new T.Scene();
    const draw = volcanicAir(scene, dungeonPlan(id, false), [{ x: 1, z: 2 }], { x: 5, z: 5 }, []);
    const steam = scene.getObjectByName('volcanic-steam') as T.InstancedMesh;
    expect(steam.geometry.type).toBe('IcosahedronGeometry');
    const pose = new T.Matrix4();
    draw(0.2);
    steam.getMatrixAt(0, pose);
    const y = pose.elements[13]!;
    expect(pose.determinant()).toBeGreaterThan(0);
    draw(0.6);
    steam.getMatrixAt(0, pose);
    expect(pose.elements[13]).toBeGreaterThan(y);
  },
);

it('弘前の橋は短い板2枚と長い板1枚に対応した独立の立体を使う', () => {
  const model = bridgeModel();
  const sizes = model.boards.map((board) => new T.Box3().setFromObject(board).getSize(new T.Vector3()));
  expect(bridgeGaps).toEqual(['short', 'short', 'long']);
  expect(sizes[0]!.x).toBeCloseTo(sizes[1]!.x, 10);
  expect(sizes[2]!.x).toBeGreaterThan(sizes[1]!.x);
  expect(sizes.every((size) => size.y > 0 && size.z > 0)).toBe(true);
  expect(model.boards.every((b) => !b.visible)).toBe(true);
  model.dispose();
});
