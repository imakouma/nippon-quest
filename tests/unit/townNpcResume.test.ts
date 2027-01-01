import { expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { FieldResumeRuntime, type RuntimeFieldNpc } from '../../src/scenes/overworld/fieldResumeRuntime';

it.each([
  ['aomori-town', 5, 10, false],
  ['aomori-town', 15, 19, false],
  ['tokyo-town', 304, 19, false],
  ['tokyo-town', 164, 19, false],
  ['aomori-town', 5, 15, true],
  ['aomori-town', 1, 19, true],
  ['aomori-dungeon', 5, 19, true],
] as const)('%s の背景 %i・行 %i から再開するとき、町人は通りを塞がない', (mapKey, index, y, restore) => {
  const runtime = new FieldResumeRuntime();
  const sprite = {
    visible: true,
    setPosition: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setVisible: vi.fn().mockReturnThis(),
    setFrame: vi.fn().mockReturnThis(),
  };
  const npc = {
    tile: 15 * 52 + 23,
    key: 'npc_talk_1',
    persistState: true,
    facing: 'down' as const,
    sprite: sprite as unknown as RuntimeFieldNpc['sprite'],
  };
  const blocked = new Set([npc.tile]);
  runtime.registerNpc(52, npc, new Map([[npc.tile, npc]]), blocked);
  const saved = { map: mapKey, tileX: 22, tileY: y, facing: 'up' as const, visible: true };
  type Input = Parameters<FieldResumeRuntime['restorePhaser']>[0];
  runtime.restorePhaser({
    mapKey,
    map: { width: 52, height: 40, getTileAt: () => ({ index }) } as unknown as Input['map'],
    collision: null,
    fieldGroundRequired: false,
    objects: [],
    progress: {
      ...createNewGame({ name: 'ハル', grade: 1 }, 100).progress,
      fieldSnapshot: { facing: 'down', objects: { [mapKey + ':' + npc.key]: saved } },
    },
  });
  expect(blocked).toEqual(new Set([restore ? y * 52 + 22 : 15 * 52 + 23]));
});
