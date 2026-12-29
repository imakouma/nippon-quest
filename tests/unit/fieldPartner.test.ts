import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import type { ContentIndex } from '../../src/core/content/loader';
import { createNewGame } from '../../src/core/state/newGame';
import type { Monster } from '../../src/core/content/schemas';
import type { PlayerLocomotionController } from '../../src/scenes/overworld/playerLocomotionController';
import { companionTrail, FieldPartner } from '../../src/scenes/overworld/fieldPartner';

const open = () => true;

describe('field companion trail', () => {
  it('takes the previous hero tile and follows a corner without cutting it', () => {
    const start = companionTrail(undefined, [4, 4], 'right', open);
    const straight = companionTrail(start, [5, 4], 'right', open);
    const corner = companionTrail(straight, [5, 3], 'up', open);
    expect(start.partner).toEqual([3, 4]);
    expect(straight).toEqual({ hero: [5, 4], partner: [4, 4], facing: 'right' });
    expect(corner).toEqual({ hero: [5, 3], partner: [5, 4], facing: 'right' });
  });

  it('starts on the hero tile when the tile behind is blocked', () => {
    expect(companionTrail(undefined, [4, 4], 'right', () => false).partner).toEqual([4, 4]);
  });

  it('places the partner behind the new hero position after a teleport', () => {
    const start = companionTrail(undefined, [4, 4], 'right', open);
    expect(companionTrail(start, [9, 9], 'up', open).partner).toEqual([9, 10]);
  });
});

it('同じ軌道と進捗の描画を省き、移動・交代・再表示時は更新する', () => {
  const sprite = {
    width: 32,
    height: 32,
    setOrigin: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setTexture: vi.fn().mockReturnThis(),
    setVisible: vi.fn().mockReturnThis(),
    setPosition: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setFlipX: vi.fn().mockReturnThis(),
    setData: vi.fn().mockReturnThis(),
  };
  const scene = {
    textures: { exists: () => true },
    add: { image: () => sprite },
  } as unknown as Phaser.Scene;
  const elevation = vi.fn(() => 0);
  const partner = new FieldPartner(
    scene,
    {} as Phaser.GameObjects.Sprite,
    {} as PlayerLocomotionController,
    16,
    { elevation, passable: open },
  );
  const first = { id: 'first', spriteKey: 'first' } as Monster;
  const second = { id: 'second', spriteKey: 'second' } as Monster;
  partner['present'](first, [4, 4], 'right', 0);
  elevation.mockClear();
  sprite.setPosition.mockClear();

  for (let i = 0; i < 60; i++) partner['present'](first, [4, 4], 'right', 0);
  expect(elevation).not.toHaveBeenCalled();
  expect(sprite.setPosition).not.toHaveBeenCalled();

  partner['present'](first, [4, 4], 'right', 0.5);
  expect(sprite.setData).toHaveBeenCalledWith('fieldPartner', { id: 'first', x: 3.5, z: 4, lift: 0.125 });
  partner['present'](first, [5, 4], 'right', 0);
  partner['present'](second, [5, 4], 'right', 0);
  expect(sprite.setTexture).toHaveBeenCalledWith('second');
  expect(sprite.setData).toHaveBeenCalledWith('fieldPartner', { id: 'second', x: 4, z: 4, lift: 0 });
  partner['present'](undefined, [5, 4], 'right', 0);
  expect(sprite.setVisible).toHaveBeenLastCalledWith(false);
  partner['present'](second, [5, 4], 'right', 0);
  expect(sprite.setVisible).toHaveBeenLastCalledWith(true);
  expect(sprite.setPosition).toHaveBeenCalledTimes(4);
});

it('同じオトモの全件検索を省き、先頭の交代と所有一覧の差し替えを反映する', () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  let uidReads = 0;
  game.party.owned = Array.from({ length: 250 }, (_, index) => ({
    get uid() {
      uidReads++;
      return String(index);
    },
    monsterId: 'first',
    level: 1,
    levelCap: 10,
    xp: 0,
  }));
  game.party.activeUid = '249';
  const get = vi.fn();
  const content = { monsters: { get } } as unknown as ContentIndex;
  const partner = new FieldPartner(
    {} as Phaser.Scene,
    {} as Phaser.GameObjects.Sprite,
    { facing: 'right', stepProgress: 0, tile: () => [4, 4] } as unknown as PlayerLocomotionController,
    16,
    { elevation: () => 0, passable: open },
  );
  const update = () => partner.update(16, game, content, 'test-field', null, 'field');
  for (let frame = 0; frame < 60; frame++) update();
  expect(uidReads).toBe(309);
  expect(get).toHaveBeenLastCalledWith('first');

  game.party.owned[0]!.monsterId = 'second';
  game.party.activeUid = '0';
  update();
  expect(get).toHaveBeenLastCalledWith('second');

  game.party.owned = [{ ...game.party.owned[0]!, monsterId: 'evolved' }];
  update();
  expect(get).toHaveBeenLastCalledWith('evolved');
  get.mockClear();
  game.party.activeUid = 'missing';
  update();
  expect(get).not.toHaveBeenCalled();
});
