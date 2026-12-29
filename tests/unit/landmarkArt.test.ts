import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { terrainElevationFromObjects } from '../../src/core/world/terrainElevation';
import {
  addRealWorldLandmarks,
  preloadRealWorldLandmarks,
} from '../../src/scenes/overworld/realWorldLandmarks';

it('requests one shared landmark layout for a prefecture and its islands', () => {
  const json = vi.fn();
  const cached = new Set<string>();
  const scene = {
    cache: { json: { exists: (key: string) => cached.has(key) } },
    load: { json },
  } as unknown as Phaser.Scene;
  preloadRealWorldLandmarks(scene, 'okinawa-enclave');
  cached.add('field.landmark-layout.okinawa');
  preloadRealWorldLandmarks(scene, 'okinawa-field');
  preloadRealWorldLandmarks(scene, 'okinawa-town');
  expect(json).toHaveBeenCalledExactlyOnceWith(
    'field.landmark-layout.okinawa',
    expect.stringContaining('okinawa/landmarks.json'),
  );
});

function register(scale: number, shore = false) {
  const name = 'aomori-wa-rasse';
  const layout = { frames: { [name]: { frame: { w: 64 } } } };
  // No texture manager or sprite factory. Only the original dimensions are needed.
  const scene = {
    cache: { json: { get: (key: string) => (key === 'field.landmark-layout.aomori' ? layout : undefined) } },
  } as unknown as Phaser.Scene;
  const object = { name, x: 80, y: 80, properties: [{ name: 'placementScale', value: scale }] };
  const landmarks = [object, { ...object, x: 16, visible: false }, { ...object, name: 'missing', x: 160 }];
  const map = {
    width: 12,
    height: 10,
    tileWidth: 16,
    tileHeight: 16,
    getObjectLayer: (id: string) => ({ objects: id === 'real-world-landmarks' ? landmarks : [] }),
    getTileAt: (x: number) => ({ index: x === 3 ? ROAD_TILE : x === 6 ? STAIRS_TILE : 1 }),
  } as unknown as Phaser.Tilemaps.Tilemap;
  const collision = {
    getTileAt: (_x: number, y: number) => shore && y > 2,
  } as unknown as Phaser.Tilemaps.TilemapLayer;
  const signs = new Map<number, () => Promise<void>>();
  const blocked = new Set<number>();
  const talk = vi.fn().mockResolvedValue(undefined);
  addRealWorldLandmarks(
    scene,
    map,
    'aomori-field',
    terrainElevationFromObjects(12, 10, 16),
    collision,
    blocked,
    signs,
    talk,
  );
  return { blocked, signs, talk };
}

it('retains the footprint and inspection without blocking roads or stairs', async () => {
  const { blocked, signs, talk } = register(1);
  expect([...blocked]).toEqual([52, 53]);
  expect([...signs.keys()]).toEqual([52, 53]);
  await signs.get(52)!();
  expect(talk).toHaveBeenCalledWith([
    { speaker: 'ねぶたの家 ワ・ラッセ（青森市）', text: '外壁を包む赤い縦のルーバー' },
  ]);
});

it('keeps the closest dry inspection point for a scaled coastal model', () => {
  const { blocked, signs } = register(0.5, true);
  expect([...blocked]).toEqual([52, 53]);
  expect([...signs.keys()]).toEqual([52, 53, 26]);
  expect(signs.get(26)).toBe(signs.get(52));
});
