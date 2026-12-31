import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../src/rendering/overworld/terrainMeshGeometry';
import { createBossMarker } from '../../src/scenes/overworld/bossMarker';

it('3Dの主の座標とIDだけを登録し、旧オーラの画像やタイマーを作らない', () => {
  const marker = { setDepth: vi.fn().mockReturnThis(), setData: vi.fn().mockReturnThis() };
  const image = vi.fn(() => marker);
  const scene = { add: { image } } as unknown as Phaser.Scene;
  const boss = createBossMarker(scene, 56, 88, 'aomori-boss-tsugaru-no-nushi');
  expect(boss.parts).toEqual([marker]);
  expect(image).toHaveBeenCalledExactlyOnceWith(56, 87, 'fld.boss.q');
  expect(marker.setData).toHaveBeenCalledWith(ENEMY_BILLBOARD_DATA_KEY, true);
  expect(marker.setData).toHaveBeenCalledWith('fieldBossId', 'aomori-boss-tsugaru-no-nushi');
});
