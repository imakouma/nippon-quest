import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { createMonsterSprite } from '../../src/scenes/battle/monsterAnimation';
import { monsterAnimationSpec } from '../../scripts/animation-production/monsterAnimation';

describe('モンスターのコマ差分', () => {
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

it('3D表示用の待機と攻撃は旧シートを読まずに動作のタイミングを保つ', () => {
  const sprite = { setData: vi.fn(), on: vi.fn(), play: vi.fn(), active: true, alpha: 1 };
  const create = vi.fn();
  const scene = {
    textures: { exists: () => true },
    anims: { exists: () => false, create },
    add: { sprite: () => sprite },
  } as unknown as Phaser.Scene;
  expect(createMonsterSprite(scene, 'aomori-ringoron', 10, 20)).toBe(sprite);
  const spec = monsterAnimationSpec('aomori-ringoron')!;
  expect(create.mock.calls.map(([config]) => config.frames.map((x: { frame: number }) => x.frame))).toEqual([
    spec.idle,
    spec.attack,
  ]);
  expect(sprite.play).toHaveBeenCalledWith(spec.key + '.idle');
  sprite.on.mock.calls[0]![1]({ key: spec.key + '.attack' });
  expect(sprite.play).toHaveBeenCalledTimes(2);
  sprite.alpha = 0;
  sprite.on.mock.calls[0]![1]({ key: spec.key + '.attack' });
  expect(sprite.play).toHaveBeenCalledTimes(2);
});
