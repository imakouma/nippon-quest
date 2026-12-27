import { Box3, Mesh, MeshStandardMaterial } from 'three';
import { expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { createHair } from '../../src/rendering/aomoriAvatar/hair';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { heroLook, HERO_HAIR_STYLES } from '../../src/rendering/characters';

it('新しい冒険は帽子なしのハルの髪・顔・服から始まり、旧セーブの色指定は残る', () => {
  const { appearance } = createNewGame({ name: 'ハル', grade: 1 }).player;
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
  expect(heroLook(legacy).cap).toBeNull();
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
