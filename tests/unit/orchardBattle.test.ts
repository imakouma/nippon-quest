import { expect, it } from 'vitest';
import type { Command } from '../../src/core/battle/types';
import { startOrchard, nextTurn, orchardMoves } from '../../src/tools/orchardBattle/trial';

const swap = (monsterIndex: number): Command => ({ kind: 'swap', monsterIndex });
const move = (skillId: string): Command =>
  skillId === 'attack'
    ? { kind: 'attack' }
    : { kind: 'skill', skillId, result: { score: 1, attempts: 1, timeMs: 1200 } };

it('plays the companion turn with the real enemy, swaps, and restarts independently', () => {
  const initial = startOrchard();
  const { state, events } = nextTurn(initial, { kind: 'wait' });
  expect(state.enemy.hp).toBeLessThan(initial.enemy.hp);
  const actors = events.flatMap((event) => (event.t === 'act' ? [event.actorId] : []));
  expect(actors.sort()).toEqual([initial.companion!.id, initial.enemy.id].sort());
  const swapped = nextTurn(state, swap(1));
  expect(swapped.state.ally.activeMonsterIndex).toBe(1);
  expect(swapped.events).toContainEqual(
    expect.objectContaining({ t: 'act', auto: true, actorId: state.ally.monsters[1]!.id }),
  );
  expect(initial.ally.activeMonsterIndex).toBe(0);
  expect(startOrchard().enemy.hp).toBe(initial.enemy.stats.hp);
});

it('can finish a fight with no canvas or persistence', () => {
  let battle = startOrchard();
  for (let i = 0; i < 20 && battle.outcome === 'ongoing'; i++)
    battle = nextTurn(battle, { kind: 'attack' }).state;
  expect(battle.outcome).toBe('victory');
});

it('resolves one chosen hero move and one automatic companion move with independent MP and matchup', () => {
  const initial = startOrchard();
  const original = structuredClone(initial);
  const moves = orchardMoves(initial);
  expect(moves).toHaveLength(4);
  expect(new Set(moves.map((m) => m.id)).size).toBe(4);
  for (const choice of moves) {
    const { state, events } = nextTurn(initial, move(choice.id));
    const actions = events.flatMap((e) => (e.t === 'act' && e.side === 'ally' ? [e] : []));
    expect(actions).toHaveLength(2);
    const hero = actions.find((e) => e.actorId === initial.ally.hero.id)!;
    expect(hero).toMatchObject(choice.id === 'attack' ? { command: 'attack' } : { skillId: choice.id });
    expect(actions).toContainEqual(
      expect.objectContaining({ actorId: initial.companion!.id, auto: true, skillId: 'sk-hinoko' }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({
        t: 'damage',
        actionId: hero.actionId,
        targetId: initial.enemy.id,
        elementMult: choice.multiplier,
      }),
    );
    expect(orchardMoves(state)).toEqual(
      moves.map((m) => (m.id === choice.id && m.mp !== null ? { ...m, mp: m.mp - 1 } : m)),
    );
    expect(state.ally.monsters[0]!.skillMp).toEqual({ 'sk-hinoko': 11 });
    expect(state.ally.monsters[0]!.skills).toEqual(initial.ally.monsters[0]!.skills);
  }
  expect(initial).toEqual(original);
});

it('changes the choices on swap and rejects stale or depleted moves without spending a turn', () => {
  const initial = startOrchard();
  const owl = nextTurn(initial, swap(1)).state;
  const ray = nextTurn(initial, swap(2)).state;
  expect(orchardMoves(owl)[0]!.id).toBe('sk-happa-tobashi');
  expect(orchardMoves(ray)[0]!.id).toBe('sk-shizuku');
  expect(nextTurn(owl, move('sk-hinoko'))).toMatchObject({ state: owl, events: [] });
  initial.ally.hero.skillMp = { 'sk-hinoko': 0 };
  expect(nextTurn(initial, move('sk-hinoko'))).toMatchObject({ state: initial, events: [] });
  expect(nextTurn(initial, move('attack')).state.enemy.hp).toBeLessThan(initial.enemy.hp);
  for (const state of [owl, ray]) {
    for (const { id } of orchardMoves(state).slice(0, 3)) {
      expect(nextTurn(state, move(id)).events).toContainEqual(
        expect.objectContaining({ t: 'act', actorId: state.ally.hero.id, skillId: id }),
      );
    }
  }
});

it('keeps hero loan MP and each companion’s automatic MP across a knockout', () => {
  const dogTurn = nextTurn(startOrchard(), move('sk-hono-no-mai')).state;
  const owlTurn = nextTurn(nextTurn(dogTurn, swap(1)).state, move('sk-happa-cutter')).state;
  const rayTurn = nextTurn(owlTurn, swap(2)).state;
  // Force a final hit instead of relying on the enemy's seeded choice to attack or defend.
  rayTurn.ally.monsters[2]!.hp = 1;
  rayTurn.ruleset = {
    ...rayTurn.ruleset,
    enemyTactics: { ...rayTurn.ruleset.enemyTactics, weights: { attack: 1, skill: 0, defend: 0 } },
  };
  const { state, events } = nextTurn(rayTurn, move('sk-mizu-teppo'));
  expect(state.ally.monsters[2]!.hp).toBe(0);
  expect(events).toContainEqual(
    expect.objectContaining({ t: 'swap', auto: true, to: dogTurn.companion!.id }),
  );
  expect(state.ally.activeMonsterIndex).toBe(0);
  expect(state.ally.hero.skillMp).toEqual({
    'sk-hono-no-mai': 11,
    'sk-happa-cutter': 17,
    'sk-mizu-teppo': 23,
  });
  expect(state.ally.monsters[0]!.skillMp).toEqual(dogTurn.ally.monsters[0]!.skillMp);
  expect(state.ally.monsters[1]!.skillMp).toEqual(owlTurn.ally.monsters[1]!.skillMp);
  expect(state.ally.monsters[2]!.skillMp).toEqual({ 'sk-shizuku': 22 });
  expect(orchardMoves(state)).toEqual(orchardMoves(dogTurn));
});
