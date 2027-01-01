import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import type { ContentIndex } from '../../src/core/content/loader';
import type { Area } from '../../src/core/content/schemas';
import { createBossMarker, placeRegionBoss } from '../../src/scenes/overworld/bossMarker';

it('3Dの主の座標とIDだけを登録し、旧オーラの画像やタイマーを作らない', () => {
  const marker = { setDepth: vi.fn().mockReturnThis(), setData: vi.fn().mockReturnThis() };
  const image = vi.fn(() => marker);
  const scene = { add: { image } } as unknown as Phaser.Scene;
  const boss = createBossMarker(scene, 56, 88, 'aomori-boss-tsugaru-no-nushi');
  expect(boss.parts).toEqual([marker]);
  expect(image).toHaveBeenCalledExactlyOnceWith(56, 87, 'fld.boss.q');
  expect(marker.setData).toHaveBeenCalledTimes(1);
  expect(marker.setData).toHaveBeenCalledWith('fieldBossId', 'aomori-boss-tsugaru-no-nushi');
});

it('地域の主も同じマーカーで占有マスと3Dモデルを保持する', () => {
  const marker = { setData: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis() };
  const image = vi.fn(() => marker);
  const scene = { add: { image } } as unknown as Phaser.Scene;
  const id = 'aomori-nebuta-musha';
  const monsters = new Map([[id, { id }]]);
  const content = { monsters } as unknown as ContentIndex;
  const area = { id: 'aomori', regions: [{ id: 'nebuta', boss: { monsterId: id } }] } as unknown as Area;
  const bosses = new Map();
  const blocked = new Set<number>();
  placeRegionBoss(scene, content, undefined, area, 'nebuta', {
    x: 8,
    y: 24,
    tile: 7,
    bosses,
    blocked,
    revealAll: false,
  });
  expect(image).toHaveBeenCalledExactlyOnceWith(8, 23, 'fld.boss.q');
  expect(marker.setData).toHaveBeenCalledExactlyOnceWith('fieldBossId', id);
  expect(blocked.has(7)).toBe(true);
  expect(bosses.get(7).boss.parts).toEqual([marker]);
});
