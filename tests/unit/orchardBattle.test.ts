import { expect, it } from 'vitest';
import { startOrchard, nextTurn, orchardMoves } from '../../src/tools/orchardBattle/trial';

it('plays the companion turn with the real enemy, swaps, and restarts independently', () => {
  const initial = startOrchard();
  const { state, events } = nextTurn(initial);
  expect(state.enemy.hp).toBeLessThan(initial.enemy.hp);
  const actors = events.flatMap((event) => (event.t === 'act' ? [event.side] : []));
  expect(actors.sort()).toEqual(['ally', 'enemy']);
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

it('offers four moves, resolves only the chosen move and uses its own MP and matchup', () => {
  const initial = startOrchard();
  const original = structuredClone(initial);
  const moves = orchardMoves(initial);
  expect(moves).toHaveLength(4);
  expect(new Set(moves.map((m) => m.id)).size).toBe(4);
  for (const move of moves) {
    const { state, events } = nextTurn(initial, move.id);
    const actions = events.filter((e) => e.t === 'act' && e.side === 'ally');
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject(move.id === 'attack' ? { command: 'attack' } : { skillId: move.id });
    expect(events).toContainEqual(
      expect.objectContaining({ t: 'damage', side: 'enemy', elementMult: move.multiplier }),
    );
    expect(orchardMoves(state)).toEqual(
      moves.map((m) => (m.id === move.id && m.mp !== null ? { ...m, mp: m.mp - 1 } : m)),
    );
    expect(state.ally.monsters[0]!.skills).toEqual(initial.ally.monsters[0]!.skills);
  }
  expect(initial).toEqual(original);
});

it('changes the choices on swap and rejects stale or depleted moves without spending a turn', () => {
  const initial = startOrchard();
  const owl = nextTurn(initial, 1).state;
  const ray = nextTurn(initial, 2).state;
  expect(orchardMoves(owl)[0]!.id).toBe('sk-happa-tobashi');
  expect(orchardMoves(ray)[0]!.id).toBe('sk-shizuku');
  expect(nextTurn(owl, 'sk-hinoko')).toMatchObject({ state: owl, events: [] });
  initial.ally.monsters[0]!.skillMp = { 'sk-hinoko': 0 };
  expect(nextTurn(initial, 'sk-hinoko')).toMatchObject({ state: initial, events: [] });
  expect(nextTurn(initial, 'attack').state.enemy.hp).toBeLessThan(initial.enemy.hp);
  for (const state of [owl, ray]) {
    for (const { id } of orchardMoves(state).slice(0, 3)) {
      expect(nextTurn(state, id).events).toContainEqual(
        expect.objectContaining({ t: 'act', side: 'ally', skillId: id }),
      );
    }
  }
});

it('keeps each loan move and its MP with the right companion across a knockout', () => {
  const dogTurn = nextTurn(startOrchard(), 'sk-hono-no-mai').state;
  const owlTurn = nextTurn(nextTurn(dogTurn, 1).state, 'sk-happa-cutter').state;
  const rayTurn = nextTurn(owlTurn, 2).state;
  const { state } = nextTurn(rayTurn, 'sk-mizu-teppo');
  expect(state.ally.monsters[2]!.hp).toBe(0);
  expect(state.ally.monsters[2]!.skillMp?.['sk-mizu-teppo']).toBe(23);
  expect(state.ally.activeMonsterIndex).toBe(0);
  expect(orchardMoves(state)).toEqual(orchardMoves(dogTurn));
});
