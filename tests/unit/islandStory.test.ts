import { beforeAll, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { islandBossIntroLines, islandBossVictoryLines } from '../../src/scenes/overworld/chapterMilestones';
import { setDictionary } from '../../src/ui/i18n';
import { content, read } from './helpers';

beforeAll(async () => {
  setDictionary((await read('i18n/ja.json')) as Record<string, unknown>);
});

it('地方の主と対面し、報酬があるときだけ終幕に獲得文を追加する', async () => {
  const c = await content();
  const gs = createNewGame({ name: 'ハル', grade: 1 }, 0);
  for (const island of c.world.islands) {
    const name = c.monsters.get(island.bossId)!.name;
    expect(islandBossIntroLines(island.id, name, 'ハル').some((line) => line.speaker === name)).toBe(true);
    const base = islandBossVictoryLines(island.id, gs, c, 0);
    const reward = islandBossVictoryLines(island.id, gs, c, 2);
    expect(base.length).toBeGreaterThan(0);
    expect(reward.slice(0, -1)).toEqual(base);
    expect(reward.at(-1)?.text).toContain('2');
  }
});
