import { describe, expect, it } from 'vitest';
import { HERO_CLOTH } from '../../src/rendering/characters';
import { customHero } from '../../src/rendering/orchardBattle/customHero';

describe('the shared Haru model in 3D battles', () => {
  it('keeps the selected height and aligns both models at ground level', () => {
    function bounds(bodyType: number) {
      const { vertices } = customHero({ hair: 0, skin: 1, cloth: 3, bodyType });
      let top = -Infinity;
      let floor = Infinity;
      for (let i = 1; i < vertices.length; i += 9) {
        top = Math.max(top, vertices[i]!);
        floor = Math.min(floor, vertices[i]!);
      }
      return { top, floor };
    }
    const normal = bounds(0);
    const small = bounds(3);
    expect(small.top).toBeLessThan(normal.top - 0.2);
    expect(small.floor).toBeCloseTo(normal.floor, 2);
  });
  it('exports the selected jacket color and indexed geometry to the battle renderer', () => {
    const cloth = 6;
    const hero = customHero({ hair: 6, skin: 6, cloth, hairStyle: 3, eyes: 1, eyeColor: 6, faceShape: 2 });
    const tint = HERO_CLOTH[cloth]
      .slice(1)
      .match(/../g)!
      .map((channel) => parseInt(channel, 16) / 255);
    let jacketVertices = 0;
    for (let i = 6; i < hero.vertices.length; i += 9) {
      if (tint.every((channel, j) => Math.abs(hero.vertices[i + j]! - channel) < 0.004)) jacketVertices++;
    }
    expect(jacketVertices).toBeGreaterThan(100);
    expect(hero.indices.length).toBeGreaterThan(0);
    expect(hero.indices.every((index) => index >= 0 && index < hero.vertices.length / 9)).toBe(true);
  });
});
