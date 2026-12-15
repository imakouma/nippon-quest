import { expect, it } from 'vitest';
import { startOrchard, nextTurn } from '../../src/tools/orchardBattle/trial';

it('plays the companion turn with the real enemy, swaps, and restarts independently', () => {
  const initial = startOrchard();
  const { state, events } = nextTurn(initial);
  expect(state.enemy.hp).toBeLessThan(initial.enemy.hp);
  expect(
    events
      .filter((e) => e.t === 'act')
      .map((e) => e.side)
      .sort(),
  ).toEqual(['ally', 'enemy']);
  expect(nextTurn(state, 1).state.ally.activeMonsterIndex).toBe(1);
  expect(initial.ally.activeMonsterIndex).toBe(0);
  expect(startOrchard().enemy.hp).toBe(initial.enemy.stats.hp);
});
it('can finish a fight with no canvas or persistence', () => {
  let battle = startOrchard();
  for (let i = 0; i < 20 && battle.outcome === 'ongoing' && battle.companion; i++)
    battle = nextTurn(battle).state;
  expect(battle.outcome).toBe('victory');
});
