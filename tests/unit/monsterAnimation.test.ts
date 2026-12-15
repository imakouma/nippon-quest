import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { createMonsterSprite } from '../../src/scenes/battle/monsterAnimation';
import { monsterAnimationSpec } from '../../src/rendering/monsterAnimation';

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

it('登録済みのアニメでは静止画を生成せず、シートが欠けたときだけ静止画を使う', () => {
  const sprite = { setData: vi.fn(), on: vi.fn(), play: vi.fn() };
  const exists = vi.fn(() => true);
  const image = vi.fn().mockReturnValue({});
  const scene = {
    textures: { exists },
    anims: { exists: () => true },
    add: { sprite: () => sprite, image },
  } as unknown as Phaser.Scene;
  const staticTexture = vi.fn(() => 'mon.aomori-ringoron');

  expect(createMonsterSprite(scene, 'aomori-ringoron', 10, 20, staticTexture)).toBe(sprite);
  expect(staticTexture).not.toHaveBeenCalled();

  exists.mockReturnValue(false);
  createMonsterSprite(scene, 'aomori-ringoron', 10, 20, staticTexture);
  expect(staticTexture).toHaveBeenCalledOnce();
  expect(image).toHaveBeenCalledWith(10, 20, 'mon.aomori-ringoron');
});
