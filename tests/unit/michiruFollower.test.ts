import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { positionMichiruFollower } from '../../src/scenes/overworld/michiruFollower';

function createFollowers() {
  const sprite = {
    x: 100,
    y: -14,
    data: new Map<string, unknown>(),
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setData: vi.fn(function (this: { data: Map<string, unknown> }, key: string, value: unknown) {
      this.data.set(key, value);
    }),
    setFrame: vi.fn(),
    setDepth: vi.fn(),
  };
  const player = {
    x: 0,
    y: 0,
    getData() {
      return 0;
    },
  };
  const follower = sprite as unknown as Phaser.GameObjects.Sprite;
  const hero = player as unknown as Phaser.GameObjects.Sprite;
  return { sprite, player, follower, hero };
}

it('遠くから主人公に戻るときは移動速度を抑え、近づくとゆっくり止まる', () => {
  const { sprite, follower, hero } = createFollowers();
  positionMichiruFollower(follower, hero, 'down', 0, 16);
  expect(100 - sprite.x).toBeLessThanOrEqual(16 * 0.13 + 0.00001);
  sprite.x = -11;
  positionMichiruFollower(follower, hero, 'down', 0, 16);
  expect(sprite.x).toBeGreaterThan(-12);
  expect(sprite.x).toBeLessThan(-11);
});

it('追従時は主人公の向きを3Dに伝え、透明なコマや描画順は更新しない', () => {
  const { sprite, follower, hero } = createFollowers();
  for (let i = 0; i < 60; i++) positionMichiruFollower(follower, hero, 'down', i * 16, 16);
  expect(sprite.setData).toHaveBeenCalledWith('michiruFacing', 'down');
  positionMichiruFollower(follower, hero, 'left', 990, 16);
  expect(sprite.setData).toHaveBeenCalledWith('michiruFacing', 'left');
  expect(sprite.setData.mock.calls.filter(([key]) => key === 'michiruFacing')).toHaveLength(2);
  expect(sprite.setFrame).not.toHaveBeenCalled();
  expect(sprite.setDepth).not.toHaveBeenCalled();
});
