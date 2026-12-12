import { expect, it } from 'vitest';
import { createAttemptEvent } from '../../src/core/learning';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';
import { assignedSkillIds } from '../../src/core/progression/subjectSkillAssignments';
import { assignedTrainingLevel } from '../../src/core/progression/assignedSkillTraining';
import {
  recordSubjectPerfect,
  subjectRoadmapProgress,
  syncSubjectRoadmap,
  unitProgress,
} from '../../src/core/progression/subjectRoadmap';
import { markPerfect, testRules, unitQuestions } from './skillUnitFixtures';

const subjects = ['kokugo', 'rika', 'shakai', 'eigo', 'seikatsu'] as const;
it.each(subjects)(
  '%s の全割当技が必要単元の最後の満点で習得・昇級する',
  (subject) => {
    const rows = Object.entries(testRules).filter(([, r]) => r.subject === subject);
    expect(rows.map(([id]) => id).sort()).toEqual([...assignedSkillIds(subject)].sort());
    for (const [id, rule] of rows) {
      const game = createNewGame({ name: 'ハル', grade: 1 });
      const displayedName = subjectRoadmapProgress(game, subject).find((skill) => skill.id === id)?.name;
      expect(displayedName, id).toEqual(expect.stringMatching(/\S/));
      const held = () => game.player.skills.includes(id);
      expect(held(), id).toBe(!rule.unlock.length);
      function finish(units: string[], level: number, learned: boolean) {
        const gates = units.flatMap((u) => unitQuestions[u]!);
        const remaining = gates.filter((q) => !game.progress.counters[subject + '-perfect:' + q]);
        const last = remaining.pop()!;
        expect(last, id).toBeDefined();
        markPerfect(game, subject, remaining);
        const row = subjectRoadmapProgress(game, subject).find((r) => r.id === id)!;
        const needs = learned ? row.needs : row.levelNeeds;
        expect(
          needs.reduce((sum, n) => sum + n.left, 0),
          id,
        ).toBe(1);
        expect(recordSubjectPerfect(game, subject, last)).toContainEqual({ id, level, learned });
        expect(recordSubjectPerfect(game, subject, last)).toEqual([]);
      }
      if (rule.unlock.length) finish(rule.unlock, 1, true);
      let level = 1;
      for (const units of rule.levels) {
        if (!units.length) break;
        finish(units, ++level, false);
      }
      expect(assignedTrainingLevel({ id, subject }, game.progress.counters)).toBe(level);
    }
  },
  30_000,
);
it.each(subjects)('%s の旧セーブは習得済みレベルだけを一度引き継ぐ', (subject) => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const locked = Object.entries(testRules).filter(([, r]) => r.subject === subject && r.unlock.length);
  const owned = locked[0]![0],
    unowned = locked[1]![0];
  delete game.progress.counters[subject + '-unit-levels'];
  game.player.skills.push(owned);
  for (const id of [owned, unowned]) game.progress.counters[subject + '-training:' + id] = 4;
  const restored = migrate(game).state;
  expect(assignedTrainingLevel({ id: owned, subject }, restored.progress.counters)).toBe(3);
  expect(assignedTrainingLevel({ id: unowned, subject }, restored.progress.counters)).toBe(1);
  expect(restored.player.skills).not.toContain(unowned);
  restored.progress.counters[subject + '-training:' + owned] = 8;
  syncSubjectRoadmap(restored, subject);
  expect(assignedTrainingLevel({ id: owned, subject }, restored.progress.counters)).toBe(3);
});

it('旧履歴に残る各教科の満点を一度だけ数え、履歴から消えたあとも保持する', () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const units = subjects.map((subject) =>
    Object.keys(unitQuestions).find(
      (unit) => unit.startsWith(subject + '.') && unitQuestions[unit]!.length > 1,
    )!,
  );
  for (const unit of units) {
    const [perfect, partial] = unitQuestions[unit]!;
    for (const [questionId, score] of [
      [perfect!, 1],
      [perfect!, 1],
      [partial!, 0.5],
    ] as const) {
      game.learning.attempts.push(
        createAttemptEvent({
          questionId,
          result: { score, timeMs: 10, attempts: 1 },
          presentedAt: 1,
          answeredAt: 2,
          sequence: game.learning.attempts.length,
          reason: 'review',
          appVersion: '0.1.0',
        }),
      );
    }
  }
  const loaded = migrate(game).state;
  loaded.learning.attempts = [];
  subjects.forEach((subject, i) => {
    const unit = units[i]!;
    const state = unitProgress(loaded, subject).get(unit)!;
    expect(state.left).toBe(state.total - 1);
  });
});
