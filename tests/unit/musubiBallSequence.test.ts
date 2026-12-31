import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { playMusubiResult } from '../../src/scenes/battle/musubiAnimation';

describe('むすび玉の結果待ち', () => {
  it.each([0, 1, 2, 3])('揺れが %i 回のとき、効果音と結果のタイミングを保つ', async (shakes) => {
    let elapsed = 0;
    const sounds: number[] = [];
    const scene = {
      time: {
        delayedCall(ms: number, done: () => void) {
          elapsed += ms;
          queueMicrotask(done);
        },
      },
    } as unknown as Phaser.Scene;
    await playMusubiResult(scene, shakes, () => sounds.push(elapsed));
    expect(sounds).toEqual([350, 1140, 1930].slice(0, shakes));
    expect(elapsed).toBe(shakes * 790 + 570);
  });
});
