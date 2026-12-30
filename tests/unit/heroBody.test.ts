import { expect, it } from 'vitest';
import { heroKey, heroLook } from '../../src/rendering/characters';
import { customHero } from '../../src/rendering/orchardBattle/customHero';

const legacy = { hair: 8, hairStyle: 4, skin: 5, cloth: 7 };
const appearance = (bodyType: number) => ({ ...legacy, bodyType });

it('体型が未指定のセーブは標準体型で表示し、変更後は見た目のキーを切り替える', () => {
  for (const battle of [false, true]) {
    const keys = [0, 1, 2, 3].map((type) => heroKey(appearance(type), {}, battle));
    expect(keys[0]).toBe(heroKey(legacy, {}, battle));
    expect(new Set(keys).size).toBe(4);
  }
  expect(heroLook(legacy)).toEqual(heroLook(appearance(0)));
});

it('戦闘の3Dモデルに体型を反映し、足の位置を揃える', () => {
  const heights = [0, 1, 2, 3].map((type) => {
    const { vertices } = customHero(appearance(type));
    let bottom = Infinity;
    let top = -Infinity;
    for (let i = 1; i < vertices.length; i += 9) {
      bottom = Math.min(bottom, vertices[i]!);
      top = Math.max(top, vertices[i]!);
    }
    expect(bottom).toBeCloseTo(0, 2);
    return top;
  });
  expect(heights[3]).toBeLessThan(heights[0]!);
  expect(new Set(heights).size).toBe(4);
});
