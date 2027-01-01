import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { queueFieldMaps } from '../../src/scenes/overworld/fieldMaps';
import { baseMapKey } from '../../src/scenes/overworld/geography';

vi.mock('../../src/scenes/overworld/startupMaps', () => ({ WORLD_MAP_KEY: 'worldmap' }));

const maps = { field: 'aomori-field', town: 'aomori-town' };
describe('field and town loading', () => {
  it.each(['tokyo-town', 'tokyo-dungeon', 'tokyo-secret'])('%s の再開時に県の名所を読み込む', (key) => {
    const json = vi.fn();
    const scene = {
      load: { json },
      cache: { tilemap: { exists: () => true }, json: { exists: () => false } },
    } as unknown as Phaser.Scene;
    queueFieldMaps(scene, key, 'tokyo-field', { field: 'tokyo-field', town: 'tokyo-town' });
    expect(json).toHaveBeenCalledWith('field.landmark-layout.tokyo', expect.any(String));
  });

  it('uses the same minimap for resume and normal travel, keeping islands separate', () => {
    expect(baseMapKey('aomori-town', maps.field)).toBe(maps.field);
    expect(baseMapKey('aomori-dungeon')).toBe(maps.field);
    expect(baseMapKey('aomori-secret', 'custom-field')).toBe('custom-field');
    expect(baseMapKey(maps.field)).toBe(maps.field);
    expect(baseMapKey('tokyo-enclave', 'tokyo-field')).toBe('tokyo-enclave');
  });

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
