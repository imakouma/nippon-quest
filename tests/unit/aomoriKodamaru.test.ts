import { act, createBattle } from '../../src/core/battle/engine';
import { partyFromGameState } from '../../src/core/battle/setup';
import { prepareOpeningEncounter } from '../../src/scenes/battle/aomoriOpeningEncounter';
import { content, deps } from './helpers';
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

it('Sannai starts with Kagurabi and its first fire skill hits Ringoron for weakness', async () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  game.progress.eventsDone.push(regionBossFlag('aomori', 'nebuta'));
  const c = await content();
  const d = await deps();
  const ally = partyFromGameState(game, c);
  const def = c.monsters.get('aomori-ringoron')!;
  const launch = {
    encounterId: 'sannai-rescue',
    encounterSource: { type: 'region-boss', regionId: 'sannai' },
    enemyId: def.id,
    level: 3,
    zone: 'field',
    isBoss: true,
  } as const;
  const enemy = prepareOpeningEncounter(launch, game, c, ally, def, 'boss');
  expect(ally.monsters[0]?.refId).toBe('iwate-kagurabi');
  expect(ally.hero.buffs.def?.turns).toBe(2);
  expect(ally.monsters[0]?.buffs.def?.turns).toBe(2);
  const state = createBattle({ ally, enemy, seed: 'sannai-weakness' }, d);
  const { events } = act(state, { kind: 'attack' }, d);
  const fire = events.find((event) => event.t === 'act' && event.skillId === 'sk-hinoko');
  if (fire?.t !== 'act') throw new Error('Kagurabi did not use its fire skill');
  expect(events).toContainEqual(
    expect.objectContaining({
      t: 'damage',
      side: 'enemy',
      actionId: fire.actionId,
      elementMult: 2,
    }),
  );
});
