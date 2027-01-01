import { beforeEach, describe, expect, it } from 'vitest';
import { existingAssetUrl, setAssetCatalog } from '../../src/rendering/assetCatalog';

import { isGameAssetPath } from '../../scripts/game-asset-policy';
import catalog from '../../assets/catalog.json';

describe('画像カタログ', () => {
  beforeEach(() => setAssetCatalog({}, '/game'));

  it('存在する完成画像だけURLを返す', () => {
    setAssetCatalog({ files: ['treasures/aomori.webp', 'sprites/monsters/ringoron.png'] }, '/game/');
    expect(existingAssetUrl('treasures/aomori.webp')).toBe('/game/assets/treasures/aomori.webp');
    expect(existingAssetUrl('treasures/missing.webp')).toBeUndefined();
  });

  it('旧カタログの画像を復元せず、配布時も素材フォルダごと除外する', () => {
    const old = [
      'items/common-musubi-dama.png',
      'motifs/aomori/ringo.png',
      'portraits/npc-aomori-shop.png',
      'sprites/monsters/a.webp',
      'sprites/animations/test.png',
      'sprites/characters/walk.png',
    ];
    setAssetCatalog({ files: old });
    for (const path of old) {
      expect(existingAssetUrl(path)).toBeUndefined();
      expect(isGameAssetPath('assets/' + path)).toBe(false);
    }
    expect(isGameAssetPath('assets/sprites')).toBe(false);
    expect(isGameAssetPath('assets/treasures/aomori.webp')).toBe(true);
    expect(catalog.files.filter((path) => path.startsWith('sprites/'))).toEqual([]);
  });

  it('不正なパスと壊れたカタログを無視する', () => {
    setAssetCatalog({ files: ['../secret.png', '/absolute.png', 1] });
    expect(existingAssetUrl('../secret.png')).toBeUndefined();
    expect(existingAssetUrl('/absolute.png')).toBeUndefined();
  });
});
