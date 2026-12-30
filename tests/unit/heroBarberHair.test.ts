import { MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createHair } from '../../src/rendering/aomoriAvatar/hair';
import { BARBER_HAIR, HERO_HAIR, HERO_HAIR_STYLES, heroLook } from '../../src/rendering/characters';
import { BARBER_HAIR_COLORS, HARU_APPEARANCE } from '../../src/shared/haruAppearance';

describe('床屋専用の髪型・髪色', () => {
  it('初期選択の色と順序を保ち、追加色も保存時の番号で表示する', () => {
    expect(HERO_HAIR_STYLES).toBe(4);
    expect(HERO_HAIR).toHaveLength(8);
    expect(BARBER_HAIR).toEqual([...HERO_HAIR, ...BARBER_HAIR_COLORS]);
    BARBER_HAIR.forEach((color, hair) => expect(heroLook({ ...HARU_APPEARANCE, hair }).hair).toBe(color));
  });

  it.each([4, 5, 6, 7])('髪型 %i を正面から見たとき、両目が髪に隠れない', (style) => {
    const material = new MeshStandardMaterial();
    const hair = createHair(material, BARBER_HAIR[8], style);
    // face.ts の左右の瞳の中心を正面から見る。
    for (const x of [-32, 32]) {
      const sight = new Raycaster(new Vector3(x, -3, 200), new Vector3(0, 0, -1), 0, 140);
      expect(sight.intersectObject(hair)).toHaveLength(0);
    }
    hair.geometry.dispose();
    material.dispose();
  });
});
