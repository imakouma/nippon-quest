import { expect, test, vi } from 'vitest';
import { createPhaserHarbor } from '../../src/scenes/overworld/phaserHarbor';

test('港では船頭の座標、陸向きの姿勢と航路だけをPhaserに登録する', () => {
  const sprite = { setDepth: vi.fn().mockReturnThis(), setData: vi.fn() };
  const scene = { textures: { exists: () => true }, add: { sprite: vi.fn(() => sprite) } };
  const data = Array.from({ length: 5 }, (_, y) =>
    Array.from({ length: 5 }, (_, x) => ({ index: y === 2 && x > 0 ? 3 : 1 })),
  );
  const npc = createPhaserHarbor(scene as never, {
    map: { width: 5, getLayer: () => ({ data }) } as never,
    tile: [0, 2],
    target: 'island',
    spawn: 'port',
    place: '島',
    back: false,
    ferryName: '船頭',
    inside: (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5,
  });
  expect(npc.tile).toBe(10);
  expect(npc.facing).toBe('left');
  expect(npc.ferry).toEqual({ map: 'island', spawn: 'port', place: '島', back: false });
  expect(npc.wanders).toBe(false);
  expect(scene.add.sprite).toHaveBeenCalledWith(8, 40, 'char.npc.pose', expect.any(Number));
  expect(sprite.setData).toHaveBeenCalledWith('townResidentId', 'ferry');
  expect(npc).not.toHaveProperty('shadow');
});
