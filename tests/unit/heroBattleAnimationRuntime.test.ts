import { describe, expect, it, vi } from 'vitest';
import {
  createHeroBattleSprite,
  heroBattlePose,
  playHeroBattleAnimation,
} from '../../src/scenes/battle/heroAnimation';

describe('主人公のバトル姿勢', () => {
  it('非表示の座標と姿勢を保ち、Phaserのアニメーションを必要としない', () => {
    const data = new Map<string, unknown>();
    const anchor = {
      setData(key: string, value: unknown) {
        data.set(key, value);
        return this;
      },
      getData(key: string) {
        return data.get(key);
      },
    };
    const scene = { add: { image: vi.fn(() => anchor) } };
    const hero = createHeroBattleSprite(scene as never, 10, 20, 'pose');
    expect(scene.add.image).toHaveBeenCalledWith(10, 20, 'pose');
    expect(heroBattlePose(hero).state).toBe('idle');
    for (const state of ['attack', 'idle', 'victory', 'hurt', 'knockout'] as const) {
      playHeroBattleAnimation(hero, state);
      const pose = heroBattlePose(hero);
      expect(pose.state).toBe(state);
      expect(Number.isFinite(pose.since)).toBe(true);
      playHeroBattleAnimation(hero, state);
      expect(heroBattlePose(hero)).toBe(pose);
    }
  });
});
