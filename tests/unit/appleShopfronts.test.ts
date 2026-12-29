import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import town from '../../maps/aomori-town.json';
import { addAppleShopfronts } from '../../src/rendering/overworld/appleShopfronts';

it('青森の七つの店は店員の真後ろの実扉にそれぞれ専用の店構えを置く', () => {
  const background = town.layers.find((l) => l.name === 'background')!.data!;
  const residents = town.layers.find((l) => l.name === 'objects')!.objects!;
  const map = {
    tileWidth: town.tilewidth,
    tileHeight: town.tileheight,
    getObjectLayer: () => ({ objects: residents }),
    getTileAt: (x: number, y: number) => ({ index: background[y * town.width + x] }),
  };
  const signs: Record<string, number[]> = {};
  const scene = {
    textures: { exists: () => true },
    add: {
      image: (x: number, y: number, key: string) => {
        expect(signs[key]).toBeUndefined();
        signs[key] = [x / town.tilewidth + 1, y / town.tileheight + 1];
        return { setOrigin: () => ({ setDepth: vi.fn() }) };
      },
    },
  };
  addAppleShopfronts(scene as unknown as Phaser.Scene, map as unknown as Phaser.Tilemaps.Tilemap);
  expect(signs).toEqual({
    'apple-front.inn': [6, 17],
    'apple-front.shop': [13, 17],
    'apple-front.smith': [37, 17],
    'apple-front.dex': [44, 17],
    'apple-front.review-exchange': [6, 29],
    'apple-front.arena': [13, 29],
    'apple-front.barber': [37, 29],
  });
});
