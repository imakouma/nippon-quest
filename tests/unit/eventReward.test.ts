import { describe, expect, it } from 'vitest';
import {
  applyFirstBossReward,
  markDone,
  rewardAreaBoss,
  TRIAL_CORE_ID,
} from '../../src/core/progression/eventReward';
import { areaBossFlag } from '../../src/core/progression/route';
import { completeIsland, rewardIslandBoss } from '../../src/core/progression/island';
import { createNewGame } from '../../src/core/state/newGame';
import { content } from './helpers';

describe('強敵の初回しれん報酬', () => {
  it.each([
    ['regionboss.aomori.towada', 1],
    ['midboss.aomori', 1],
    ['boss.aomori', 2],
    ['lastboss.aomori', 3],
  ])('%s の初回だけ核を %i 個付与する', (flag, count) => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const complete = (state: typeof game) => markDone(state, { flag });

    const first = applyFirstBossReward(game, complete, count);
    const repeated = applyFirstBossReward(first.state, complete, count);

    expect(first.awarded).toBe(count);
    expect(first.state.progress.eventsDone).toContain(flag);
    expect(first.state.inventory[TRIAL_CORE_ID]).toBe(count);
    expect(repeated).toEqual({ state: first.state, awarded: 0 });
  });

  it('地方ボスは次地方を訪問済みにせず、島クリア時に初回だけ4個付与する', async () => {
    const c = await content();
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.progress.areaSigns = [...c.world.islands.find((island) => island.id === 'tohoku')!.areas];
    const complete = (state: typeof game) => completeIsland(state, c.world, 'tohoku', 200);

    const first = applyFirstBossReward(game, complete, 4);
    const repeated = applyFirstBossReward(first.state, complete, 4);

    expect(first.state.progress.islandsCleared).toEqual(['tohoku']);
    expect(first.state.progress.counters['visit:hokkaido-field']).toBeUndefined();
    expect(first.state.inventory[TRIAL_CORE_ID]).toBe(4);
    expect(repeated).toEqual({ state: first.state, awarded: 0 });
  });

  it.each([0, 1])('地方ボス撃破を記録し、残り容量 %s に収まった核だけを獲得とする', async (room) => {
    const c = await content();
    const game = createNewGame({ name: 'ハル', grade: 1 });
    game.progress.areaSigns = [...c.world.islands.find((island) => island.id === 'tohoku')!.areas];
    game.inventory[TRIAL_CORE_ID] = Number.MAX_SAFE_INTEGER - room;

    const reward = rewardIslandBoss(game, c.world, 'tohoku');
    expect(reward.state.progress.islandsCleared).toEqual(['tohoku']);
    expect(reward.state.inventory[TRIAL_CORE_ID]).toBe(Number.MAX_SAFE_INTEGER);
    expect(reward.awarded).toBe(room);
    expect(rewardIslandBoss(reward.state, c.world, 'tohoku')).toEqual({ state: reward.state, awarded: 0 });
  });

  it('古い不整合セーブの県しるしを直しても、撃破済みなら核は再付与しない', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.progress.eventsDone.push(areaBossFlag('aomori'));

    const repaired = rewardAreaBoss(game, 'aomori');

    expect(repaired.awarded).toBe(0);
    expect(repaired.state.progress.areaSigns).toContain('aomori');
    expect(repaired.state.inventory[TRIAL_CORE_ID]).toBeUndefined();
    expect(game.progress.areaSigns).toEqual([]);
  });
});
