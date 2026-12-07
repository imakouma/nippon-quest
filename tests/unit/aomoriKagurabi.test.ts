import { describe, expect, it } from 'vitest';
import { aomoriKagurabiPhase, setAomoriKagurabiPhase } from '../../src/core/progression/aomoriKagurabi';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { regionBossFlag } from '../../src/core/progression/route';
import { presentAomoriTemporaryDeparture } from '../../src/scenes/overworld/aomoriRescueRoute';
import { hasSeenAomoriTownPaper } from '../../src/scenes/overworld/aomoriPaper';
import { createNewGame } from '../../src/core/state/newGame';

describe('青森のカグラビ一時同行', () => {
  it('初戦勝利後に始まり、一時同行と離脱は正式な仲間を変更しない', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 });
    expect(aomoriKagurabiPhase(game)).toBe('inactive');
    game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
    expect(aomoriKagurabiPhase(game)).toBe('rescue');
    const joined = setAomoriKagurabiPhase(game, 'following');
    joined.progress.eventsDone = [...joined.progress.eventsDone, regionBossFlag('aomori', 'nebuta')];
    expect(aomoriKagurabiPhase(joined)).toBe('following');
    expect(joined.party).toEqual(game.party);
    expect(aomoriKagurabiPhase(setAomoriKagurabiPhase(joined, 'departed'))).toBe('inactive');
  });

  it('離脱の説明を中断したら同行状態を維持し、見終わってから離脱を記録する', async () => {
    let game = setAomoriKagurabiPhase(createNewGame({ name: 'ハル', grade: 1 }), 'following');
    game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
    const interrupted = new AbortController();
    const field = {
      gs: () => game,
      setGame: (next: typeof game) => {
        game = next;
      },
      talk: async () => {
        expect(aomoriKagurabiPhase(game)).toBe('following');
        expect(hasSeenAomoriTownPaper(game)).toBe(false);
        interrupted.abort();
      },
    };

    await expect(
      presentAomoriTemporaryDeparture(field, 'aomori-field', 'sannai', interrupted.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(aomoriKagurabiPhase(game)).toBe('following');
    await presentAomoriTemporaryDeparture(
      { ...field, talk: async () => {} },
      'aomori-field',
      'sannai',
      new AbortController().signal,
    );
    expect(aomoriKagurabiPhase(game)).toBe('inactive');
    expect(hasSeenAomoriTownPaper(game)).toBe(true);
  });

  it('ぬしを倒した旧セーブに救援戦を追加しない', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 });
    game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
    game.progress.eventsDone.push(regionBossFlag('aomori', 'nebuta'));
    expect(aomoriKagurabiPhase(game)).toBe('inactive');
  });
});
