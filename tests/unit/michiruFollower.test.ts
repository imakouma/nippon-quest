import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import { positionMichiruFollower } from '../../src/scenes/overworld/michiruFollower';

function createFollowers() {
  const sprite = {
    x: 100,
    y: -14,
    frame: { name: -1 },
    depth: 0,
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setData() {
      return this;
    },
    setFrame(frame: number) {
      this.frame.name = frame;
      return this;
    },
    setDepth(depth: number) {
      this.depth = depth;
      return this;
    },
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

it('固定位置の60フレームで羽と描画順を変化したときだけ更新する', () => {
  const { sprite, player, follower, hero } = createFollowers();
  const setFrame = vi.spyOn(sprite, 'setFrame');
  const setDepth = vi.spyOn(sprite, 'setDepth');
  const delta = 1000 / 60;
  for (let frame = 0; frame < 60; frame++)
    positionMichiruFollower(follower, hero, 'down', frame * delta, delta);

  expect(setFrame).toHaveBeenCalledTimes(10);
  expect(setDepth).toHaveBeenCalledTimes(1);
  player.y++;
  positionMichiruFollower(follower, hero, 'left', 990, delta);
  expect(setFrame).toHaveBeenCalledTimes(11);
  expect(setDepth).toHaveBeenLastCalledWith(2);
});
