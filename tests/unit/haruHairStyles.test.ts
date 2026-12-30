import { Box3, Mesh, MeshStandardMaterial } from 'three';
import { expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { createHair } from '../../src/rendering/aomoriAvatar/hair';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { heroLook, HERO_HAIR_STYLES } from '../../src/rendering/characters';

it('新しい冒険は帽子なしのハルの髪・顔・服から始まり、旧セーブの色指定は残る', () => {
  const { appearance, equipment } = createNewGame({ name: 'ハル', grade: 1 }).player;
  expect(appearance).toMatchObject({ hair: 1, skin: 1, cloth: 5, hairStyle: 0 });
  const sample = createHaru();
  const chosen = createHaru(appearance);
  function colors(hero: typeof sample) {
    const data: Float32Array[] = [];
    hero.root.traverse((o) => {
      if (o instanceof Mesh) data.push(o.geometry.getAttribute('color').array);
    });
    return data;
  }
  const base = colors(sample);
  const actual = colors(chosen);
  expect(actual.map((buffer) => buffer.length)).toEqual(base.map((buffer) => buffer.length));
  expect(actual.every((buffer, index) => buffer.every((v, i) => v === base[index]![i]))).toBe(true);
  const legacy = { hair: 0, skin: 0, cloth: 0 };
  expect(equipment.head).toBeUndefined();
  expect(heroLook(legacy).hair).not.toEqual(heroLook(appearance).hair);
  sample.dispose();
  chosen.dispose();
});

it('4種類は髪色が同じでもシルエットが異なり、ショートは元の髪型を保つ', () => {
  const material = new MeshStandardMaterial();
  const cuts = Array.from({ length: HERO_HAIR_STYLES }, (_, i) => createHair(material, '#543122', i));
  const bounds = cuts.map((cut) => new Box3().setFromObject(cut, true));
  expect(cuts.every((cut) => cut.children.length === 0)).toBe(true);
  expect(new Set(bounds.map((box) => JSON.stringify(box))).size).toBe(4);
  expect(bounds[0]).toEqual(new Box3().setFromObject(createHair(material), true));
  expect(bounds[3]!.min.y).toBeLessThan(bounds[1]!.min.y);
  expect(bounds[2]!.min.y).toBeGreaterThan(bounds[1]!.min.y);
});

it('目と輪郭を試したあと、元の顔と選んだ髪型に正確に戻せる', () => {
  const actor = createHaru({ hair: 6, skin: 3, cloth: 8, hairStyle: 3, eyes: 1, faceShape: 2, eyeColor: 5 });
  const [head, gaze, hair] = actor.root.getObjectByName('head')!.children as Mesh[];
  const points = (mesh: Mesh) => mesh.geometry.getAttribute('position').array.slice();
  const original = [points(head!), points(gaze!), points(hair!)];
  actor.setEyes(2);
  const sharp = points(gaze!);
  actor.setEyes(0);
  expect(points(gaze!)).not.toEqual(sharp);
  expect(points(gaze!)).not.toEqual(original[1]);
  actor.setFaceShape(1);
  expect(points(head!)).not.toEqual(original[0]);
  actor.setFaceShape(0);
  actor.setEyes(1);
  actor.setFaceShape(2);
  expect([points(head!), points(gaze!), points(hair!)]).toEqual(original);
  actor.dispose();
});

it('床屋限定の4種類は結び目や毛先が前後左右から見分けられ、ミチルの髪型に影響しない', () => {
  const material = new MeshStandardMaterial();
  const bounds = (style: number, companion = false) => {
    const hair = createHair(material, '#784522', style, companion);
    const box = new Box3().setFromObject(hair, true);
    hair.geometry.dispose();
    return box;
  };
  const pony = bounds(4);
  const twins = bounds(5);
  const bun = bounds(6);
  const waves = bounds(7);
  expect(pony.min.z).toBeLessThan(-125);
  expect(pony.max.x).toBeGreaterThan(-pony.min.x + 20);
  expect(twins.max.x).toBeGreaterThan(140);
  expect(twins.min.x).toBeLessThan(-140);
  expect(bun.max.y).toBeGreaterThan(165);
  expect(waves.min.y).toBeLessThan(-92);
  const michiru = bounds(0, true);
  for (const style of [4, 5, 6, 7]) expect(bounds(style, true)).toEqual(michiru);
  material.dispose();
});
