import { bridgeGaps, bridgeModel } from '../../src/rendering/hirosakiBridge';
import * as T from 'three';
import { expect, it } from 'vitest';
import { festivalLighting } from '../../src/rendering/festivalLighting';
import { volcanicAir } from '../../experiments/aomori-3d/dungeon/mist';
import { dungeonPlan } from '../../experiments/aomori-3d/dungeon/plan';

it('祭りの提灯を必要時だけ作り、夜明けに元の光源を復元する', () => {
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xffeedd, 2.4);
  const sky = new T.HemisphereLight(0xffffee, 0x987777, 1.7);
  scene.add(sun, sky);
  const light = festivalLighting(scene);
  const at = { x: 10, y: 1, z: 8 };
  light(false, at, 0);
  expect(scene.children).toHaveLength(2);
  light(true, at, 1);
  const lanterns = scene.getObjectByName('festival-lanterns')!;
  expect(lanterns.visible).toBe(true);
  expect(lanterns.getObjectsByProperty('type', 'PointLight')).toHaveLength(2);
  expect(sun.intensity).toBeLessThan(1);
  light(false, at, 2);
  expect(lanterns.visible).toBe(false);
  expect([sun.intensity, sky.intensity, sky.groundColor.getHex(), sun.color.getHex()]).toEqual([
    2.4, 1.7, 0x987777, 0xffeedd,
  ]);
});

it.each(['aomori', 'kanagawa', 'nagasaki'] as const)(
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
