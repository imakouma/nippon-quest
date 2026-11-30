import { expect, it } from 'vitest';
import questionUnits from '../../content/math-roadmap-questions.json';
import requirements from '../../content/math-skill-prerequisites.json';
import otherQuestions from '../../content/subject-roadmap-questions.json';
import { createNewGame } from '../../src/core/state/newGame';
import { recordMathPerfect, mathRoadmapProgress } from '../../src/core/progression/mathRoadmap';
import { content, read } from './helpers';
import { QuestionBank } from '../../src/questions/engine/bank';
import { canonicalUnitId } from '../../src/core/learning/unitAliases';
it('matches the playable bank across all six grades', async () => {
  const c = await content();
  const { bank } = await QuestionBank.load([...new Set(Object.values(c.questionFilesByGrade!).flat())], read);
  const units: Record<string, string[]> = {};
  for (const q of bank.all()) (units[canonicalUnitId(q.unit)] ??= []).push(q.id);
  expect(units).toEqual({ ...questionUnits, ...otherQuestions });
});

it('unlocks each move exactly at its last required perfect answer', () => {
  expect(Object.keys(requirements)).toHaveLength(78);
  for (const [id, required] of Object.entries(requirements)) {
    const game = createNewGame({ name: 'ハル', grade: 1 });
    if (!required.length) {
      expect(game.player.skills).toContain(id);
      continue;
    }
    const ids = required.flatMap((unit) => questionUnits[unit as keyof typeof questionUnits]);
    const last = ids.pop()!;
    for (const q of ids) game.progress.counters['addition-perfect:' + q] = 1;
    const before = mathRoadmapProgress(game).find((s) => s.id === id)!;
    expect(before.learned).toBe(false);
    expect(before.needs.reduce((n, u) => n + u.left, 0)).toBe(1);
    expect(recordMathPerfect(game, last).some((s) => s.id === id && s.learned)).toBe(true);
    expect(recordMathPerfect(game, last)).toEqual([]);
  }
});
