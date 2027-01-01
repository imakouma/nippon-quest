import { describe, expect, it } from 'vitest';
import { isGameAssetPath } from '../../scripts/game-asset-policy';
import catalog from '../../assets/catalog.json';

describe('配信画像カタログ', () => {
  it('旧2D画像を復元せず、配布時も素材フォルダごと除外する', () => {
    const old = [
      'items/common-musubi-dama.png',
      'motifs/aomori/ringo.png',
      'portraits/npc-aomori-shop.png',
      'sprites/monsters/a.webp',
      'sprites/animations/test.png',
      'sprites/characters/walk.png',
      'treasures/aomori.webp',
    ];
    for (const path of old) expect(isGameAssetPath('assets/' + path)).toBe(false);
    expect(isGameAssetPath('assets/sprites')).toBe(false);
    expect(catalog.files.filter((path) => /^(sprites|treasures)\//.test(path))).toEqual([]);
  });
});
