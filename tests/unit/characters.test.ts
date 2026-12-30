import { describe, expect, it } from 'vitest';
import { HERO_FEET_ORIGIN_Y, HERO_H, HERO_W, heroKey } from '../../src/rendering/characters';
import { NQ48 } from '../../src/rendering/palette';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';

describe('主人公の3Dモデルと動作の同期', () => {
  it('フィールドの位置管理に使う幅・高さ・足元を保つ', () => {
    expect([HERO_W, HERO_H, HERO_H * HERO_FEET_ORIGIN_Y]).toEqual([24, 32, 24]);
  });

  it.each([false, true])('全5部位の変更を区別し、装備順には依存しない（戦闘 %s）', (battle) => {
    const gear = {
      head: 'aomori-nebuta-no-kabuto',
      chest: 'aomori-meisan-ringo',
      legs: 'aomori-hiba-no-koshiate',
      feet: 'aomori-tsugaru-nuri-boots',
      weapon: 'common-renshu-no-bou',
    };
    const dressed = heroKey(HARU_APPEARANCE, gear, battle);
    const reversed = Object.fromEntries(Object.entries(gear).reverse());
    expect(heroKey(HARU_APPEARANCE, reversed, battle)).toBe(dressed);
    for (const slot of Object.keys(gear)) {
      expect(heroKey(HARU_APPEARANCE, { ...gear, [slot]: undefined }, battle), slot).not.toBe(dressed);
    }
  });
});

describe('パレット NQ-48', () => {
  it('48 色・重複なし・#rrggbb', () => {
    expect(NQ48).toHaveLength(48);
    expect(new Set(NQ48).size).toBe(48);
    for (const c of NQ48) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });
});
