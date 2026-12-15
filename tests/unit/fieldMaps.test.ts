import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { buildTownTreeTexture } from '../../src/rendering/overworld/townTreeArt';
import { buildTownViewTexture } from '../../src/rendering/overworld/townViewArt';
import { prepareNearbyTown } from '../../src/scenes/overworld/townPresentation';
import { queueFieldMaps } from '../../src/scenes/overworld/fieldMaps';

vi.mock('../../src/scenes/overworld/townPresentation', () => ({ prepareNearbyTown: vi.fn() }));
vi.mock('../../src/scenes/overworld/startupMaps', () => ({ WORLD_MAP_KEY: 'worldmap' }));
vi.mock('../../src/rendering/overworld/townTreeArt', () => ({ buildTownTreeTexture: vi.fn() }));
vi.mock('../../src/rendering/overworld/townViewArt', () => ({ buildTownViewTexture: vi.fn() }));

const maps = { field: 'iwate-field', town: 'iwate-town' };
const art = (mapsInCache: string[], townSpritesReady = false) => {
  const load = { tilemapTiledJSON: vi.fn(), spritesheet: vi.fn(), atlas: vi.fn(), once: vi.fn() };
  const scene = {
    load,
    cache: {
      tilemap: { exists: (key: string) => mapsInCache.includes(key) },
      json: { exists: () => true },
    },
    textures: { exists: (key: string) => townSpritesReady && key.startsWith('char.npc.town.') },
  } as unknown as Phaser.Scene;
  return { scene, load };
};

describe('field and town loading', () => {
  it('queues the local town and prepares its shared art during the field load', () => {
    const { scene, load } = art([maps.field]);
    queueFieldMaps(scene, maps.field, maps.field, maps);
    expect(load.tilemapTiledJSON.mock.calls.map(([key]) => key)).toEqual([maps.town]);
    expect(load.once).toHaveBeenCalledWith('complete', expect.any(Function));
    load.once.mock.calls[0]![1]();
    expect(prepareNearbyTown).toHaveBeenCalledWith(scene, maps.town);
    expect(load.spritesheet).toHaveBeenCalledTimes(20);
    expect(buildTownTreeTexture).toHaveBeenCalledWith(scene);
    expect(buildTownViewTexture).toHaveBeenCalledWith(scene);
  });

  it('reuses the prepared town on entry and retries assets that were unavailable', () => {
    const ready = art([maps.field, maps.town], true);
    queueFieldMaps(ready.scene, maps.town, maps.field, maps);
    expect(ready.load.tilemapTiledJSON).not.toHaveBeenCalled();
    expect(ready.load.spritesheet).not.toHaveBeenCalled();

    const missing = art([maps.field]);
    queueFieldMaps(missing.scene, maps.town, maps.field, maps);
    expect(missing.load.tilemapTiledJSON.mock.calls.map(([key]) => key)).toEqual([maps.town]);
    expect(missing.load.spritesheet).toHaveBeenCalledTimes(20);
  });

  it('limits dungeon entry to the current map, minimap field and ferry sprite', () => {
    const { scene, load } = art([]);
    queueFieldMaps(scene, 'iwate-dungeon', maps.field, maps);
    expect(load.tilemapTiledJSON.mock.calls.map(([key]) => key)).toEqual(['iwate-dungeon', maps.field]);
    expect(load.spritesheet.mock.calls.map(([key]) => key)).toEqual(['char.npc.town.07']);
  });
});
