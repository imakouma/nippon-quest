import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { queueFieldMaps } from '../../src/scenes/overworld/fieldMaps';

vi.mock('../../src/scenes/overworld/startupMaps', () => ({ WORLD_MAP_KEY: 'worldmap' }));

const maps = { field: 'aomori-field', town: 'aomori-town' };
describe('field and town loading', () => {
  it.each([
    [maps.field, [maps.field], [maps.town]],
    [maps.town, [maps.field, maps.town], []],
    [maps.town, [maps.field], [maps.town]],
    ['aomori-dungeon', [], ['aomori-dungeon', maps.field]],
    ['tokyo-enclave', [], ['tokyo-enclave', maps.field]],
  ] as const)('loads map data without retired sprites or tile images for %s', (key, cached, expected) => {
    const load = { tilemapTiledJSON: vi.fn(), spritesheet: vi.fn(), image: vi.fn(), once: vi.fn() };
    const scene = {
      load,
      cache: {
        tilemap: { exists: (id: string) => cached.some((item) => item === id) },
        json: { exists: () => true },
      },
      textures: { exists: () => false },
    } as unknown as Phaser.Scene;
    queueFieldMaps(scene, key, maps.field, maps);
    expect(load.tilemapTiledJSON.mock.calls.map(([id]) => id)).toEqual(expected);
    expect(load.spritesheet).not.toHaveBeenCalled();
    expect(load.image).not.toHaveBeenCalled();
    expect(load.once).not.toHaveBeenCalled();
  });
});
