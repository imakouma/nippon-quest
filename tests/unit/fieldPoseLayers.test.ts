import type Phaser from 'phaser';
import { it, expect, vi } from 'vitest';
import { createMapLayers } from '../../src/scenes/overworld/mapLayers';
import { createPhaserMapObjectMovementRunner } from '../../src/scenes/overworld/phaserMapObjectMovementPorts';
import type { WanderingNpc } from '../../src/scenes/overworld/npcWander';

it('装飾の原図があっても背景と衝突判定のレイヤーだけを生成する', () => {
  const layer = { setVisible: vi.fn() };
  const map = {
    width: 2,
    height: 2,
    getObjectLayer: () => undefined,
    getLayer: () => ({}),
    addTilesetImage: () => ({}),
    createLayer: vi.fn((_name: string) => layer),
  };
  const scene = { make: { tilemap: () => map } } as unknown as Phaser.Scene;
  const result = createMapLayers(scene, 'test-town', 16);
  expect(result?.[2]).toBe(layer);
  expect(map.createLayer.mock.calls.map(([key]) => key)).toEqual(['background', 'collision']);
  expect(layer.setVisible).toHaveBeenCalledWith(false);
});

it('未使用の感情演出で空の文字を作らず、待機中の中断と占有マスを保つ', async () => {
  const remove = vi.fn();
  const delayedCall = vi.fn(() => ({ remove }));
  const scene = { time: { now: 12, delayedCall } } as unknown as Phaser.Scene;
  const npc = {
    key: 'npc',
    tile: 3,
    sprite: { visible: true },
    moving: false,
    nextMoveAt: 0,
  } as unknown as WanderingNpc;
  const blocked = new Set([3]);
  const runner = createPhaserMapObjectMovementRunner({
    scene,
    objects: new Map([[3, npc]]),
    blocked,
    tileSize: 16,
    stepMs: 120,
    inside: () => true,
    indexOf: () => 3,
    isBlocked: () => false,
    isTransition: () => false,
    playerTile: () => [0, 0],
    frame: () => 0,
  });
  const stop = new AbortController();
  const result = runner(
    { type: 'movement', objectId: 'npc', commands: [{ type: 'emote', emote: '!' }] },
    stop.signal,
  );
  await vi.waitFor(() => expect(delayedCall).toHaveBeenCalled());
  stop.abort();
  await expect(result).rejects.toMatchObject({ name: 'AbortError' });
  expect(delayedCall).toHaveBeenCalledWith(600, expect.any(Function));
  expect(remove).toHaveBeenCalledWith(false);
  expect(npc.moving).toBe(false);
  expect(blocked.has(3)).toBe(true);
});
