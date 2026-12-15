import { expect, it } from 'vitest';
import { orchardQuestion } from '../../src/tools/orchardBattle/questions';
import {
  startOrchard,
  orchardCommands,
  orchardCharges,
  orchardItems,
  nextTurn,
} from '../../src/tools/orchardBattle/trial';

const perfect = { score: 1, attempts: 1, timeMs: 1200 };
const fire = { kind: 'skill', skillId: 'sk-hinoko', result: perfect } as const;

it('opens on the four main commands, offers recruitment at low HP, and resets after escape', () => {
  const battle = startOrchard();
  expect(orchardCommands(battle).map((o) => o.kind)).toEqual(['skill', 'item', 'swap', 'flee']);
  expect(battle.ally.hero.name).toBeTruthy();
  expect(nextTurn(battle, { kind: 'flee' }).events.some((e) => e.t === 'fleeAttempt')).toBe(true);
  battle.enemy.hp = 1;
  expect(orchardCommands(battle).at(-1)?.kind).toBe('recruit');
  expect(
    nextTurn(battle, { kind: 'recruit', result: perfect }).events.some((e) => e.t === 'recruitAttempt'),
  ).toBe(true);
  expect(startOrchard().turn).toBe(1);
});

it('charges the right subject from actual answer scores, blocks early casts, and spends the gauge', () => {
  const battle = startOrchard();
  const burst = { ...fire, skillId: 'sk-burst-kokugo' };
  expect(orchardCharges(battle).every((g) => g.value === 0 && !g.ready)).toBe(true);
  expect(nextTurn(battle, burst).state.turn).toBe(1);
  const missed = nextTurn(battle, { ...fire, result: { ...perfect, score: 0 } }).state;
  expect(missed.player.subjectGauges.kokugo).toBe(15);
  const first = nextTurn(battle, fire).state;
  expect(first.player.subjectGauges.kokugo).toBe(60);
  const second = nextTurn(first, fire).state;
  expect(second.player.comboCount).toBe(2);
  expect(
    orchardCharges(second)
      .filter((g) => g.ready)
      .map((g) => g.skill.id),
  ).toEqual([burst.skillId]);
  const { events, state } = nextTurn(second, burst);
  expect(events).toContainEqual(expect.objectContaining({ t: 'gaugeUse', amount: 100 }));
  expect(state.player.subjectGauges.kokugo).toBe(60);
});

it('uses supplies only on valid targets and keeps the original inventory intact on restart', () => {
  const battle = startOrchard();
  const food = orchardItems(battle).find((o) => o.item.use?.heal)!;
  const command = { kind: 'item', itemId: food.item.id } as const;
  expect(food.disabled).toBe(true);
  expect(nextTurn(battle, command).state.turn).toBe(1);
  battle.ally.monsters[0]!.hp = 1;
  const { state, events } = nextTurn(battle, command);
  expect(events).toContainEqual(
    expect.objectContaining({ t: 'heal', targetId: battle.companion!.id, amount: 20 }),
  );
  expect(state.ally.items[command.itemId]).toBe(food.count - 1);
  expect(startOrchard().ally.items[command.itemId]).toBe(food.count);
});

it('keeps the correct choice with each question as the positions rotate', () => {
  for (const { skill } of orchardCharges(startOrchard())) {
    const answers = new Map<string, string>();
    const slots = new Set<number>();
    for (let turn = 1; turn <= 12; turn++) {
      const { prompt, choices, correctIndex } = orchardQuestion(skill.subject, turn);
      expect(new Set(choices).size).toBe(4);
      expect(choices[correctIndex]).toBeTruthy();
      const answer = choices[correctIndex]!;
      if (answers.has(prompt)) expect(answer).toBe(answers.get(prompt));
      answers.set(prompt, answer);
      slots.add(correctIndex);
    }
    expect(answers.size).toBe(3);
    expect(slots.size).toBe(4);
  }
});

it('does not end the turn loop when the last companion falls and the hero can still fight', () => {
  const battle = startOrchard();
  for (const [i, monster] of battle.ally.monsters.entries()) monster.hp = i === 0 ? 1 : 0;
  const alone = nextTurn(battle, fire).state;
  expect(alone.companion).toBeNull();
  expect(alone.outcome).toBe('ongoing');
  expect(orchardCommands(alone).find((option) => option.kind === 'swap')?.disabled).toBe(true);
  expect(nextTurn(alone, fire).state.enemy.hp).toBeLessThan(alone.enemy.hp);
});
