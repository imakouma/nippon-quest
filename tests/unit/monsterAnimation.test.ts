import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { createMonsterAnchor } from '../../src/scenes/battle/monsterAnimation';
import { monsterAnimationSpec } from '../../scripts/animation-production/monsterAnimation';

describe('制作台帳のコマ差分', () => {
  it('リンゴロンだけに透過8コマを割り当てる', () => {
    const spec = monsterAnimationSpec('aomori-ringoron');
    expect(spec?.frameWidth).toBe(128);
    expect(spec?.frameHeight).toBe(128);
    expect(spec?.idle).toEqual([0, 1, 0, 3, 0, 2, 0]);
    expect(spec?.attack).toEqual([4, 5, 6, 7, 0]);
    expect(spec?.path).toBe('sprites/animations/aomori-ringoron-v1.png');
  });

  it('未登録IDは既存の絵を保つ', () => {
    expect(monsterAnimationSpec('not-in-game-character')).toBeUndefined();
    expect(monsterAnimationSpec('unreleased-form-id')).toBeUndefined();
  });
});

it('戦闘ではモンスター別のコマや再生ループを作らず、位置と生存状態だけを保持する', () => {
  const setAlpha = vi.fn();
  const image = vi.fn(() => ({ setAlpha }));
  const scene = {
    textures: { exists: () => true },
    add: { image },
  } as unknown as Phaser.Scene;
  createMonsterAnchor(scene, 10, 20);
  createMonsterAnchor(scene, 30, 40, 'mon.aomori-ringoron', 0);
  expect(image.mock.calls).toEqual([
    [10, 20, 'mon.battle.pose'],
    [30, 40, 'mon.aomori-ringoron.battle-rear'],
  ]);
  expect(setAlpha.mock.calls).toEqual([[1], [0]]);
});
