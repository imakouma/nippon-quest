import { expect, it } from 'vitest';
import type Phaser from 'phaser';
import { positionMichiruFollower } from '../../src/scenes/overworld/michiruFollower';

it('遠くから主人公に戻るときは移動速度を抑え、近づくとゆっくり止まる', () => {
  const sprite = {
    x: 100,
    y: -14,
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setData() {
      return this;
    },
    setFrame() {
      return this;
    },
    setDepth() {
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
  positionMichiruFollower(follower, hero, 'down', 0, 16);
  expect(100 - sprite.x).toBeLessThanOrEqual(16 * 0.13 + 0.00001);
  sprite.x = -11;
  positionMichiruFollower(follower, hero, 'down', 0, 16);
  expect(sprite.x).toBeGreaterThan(-12);
  expect(sprite.x).toBeLessThan(-11);
});
