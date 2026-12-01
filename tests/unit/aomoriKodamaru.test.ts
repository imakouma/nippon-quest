import { expect, it } from 'vitest';
import { aomoriKodamaruPhase, setAomoriKodamaruPhase } from '../../src/core/progression/aomoriKodamaru';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { regionBossFlag } from '../../src/core/progression/route';
import { createNewGame } from '../../src/core/state/newGame';

it('opens the Sannai rescue after Nebuta and keeps temporary followers separate from the party', () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  expect(aomoriKodamaruPhase(game)).toBe('inactive');
  game.progress.eventsDone.push(regionBossFlag('aomori', 'nebuta'));
  expect(aomoriKodamaruPhase(game)).toBe('rescue');
  game.progress.eventsDone.push(regionBossFlag('aomori', 'sannai'));
  expect(aomoriKodamaruPhase(game)).toBe('inactive');
  const following = setAomoriKodamaruPhase(game, 'following');
  expect(aomoriKodamaruPhase(following)).toBe('following');
  expect(following.party).toEqual(game.party);
  expect(aomoriKodamaruPhase(setAomoriKodamaruPhase(following, 'departed'))).toBe('inactive');
});
