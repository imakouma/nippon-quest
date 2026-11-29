import { expect, it } from 'vitest';
import { content, read } from './helpers';
import { createNewGame } from '../../src/core/state/newGame';
import { canonicalUnitId } from '../../src/core/learning/unitAliases';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';
import { QuestionBank } from '../../src/questions/engine/bank';
import { assignedSkillForQuestion } from '../../src/core/progression/subjectSkillAssignments';
import { heroSkillEditor } from '../../src/scenes/overworld/heroSkillEditor';
import type { QuestionBase } from '../../src/questions/contracts';

it('distinct perfect answers in the playable bank train addition and unlock its successor', async () => {
  const c = await content();
  const { bank } = await QuestionBank.load(c.questionFilesByGrade!['1']!, read);
  const math = bank.subject('sansu');
  let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
  const answer = (q: QuestionBase, score = 1) =>
    recordLearningResult(
      game,
      q,
      { questionId: q.id, score, timeMs: 100, attempts: 1 },
      1,
      2,
      'battle',
      undefined,
      bank,
    );
  const unit = (suffix: string) => math.filter((q) => canonicalUnitId(q.unit) === 'sansu.g1.' + suffix);
  const starter = unit('legacy-math-1-1');
  expect(starter.length).toBeGreaterThan(1);
  starter.slice(1).forEach((q) => answer(q));
  answer(starter[0]!, 0.5);
  expect(game.player.skills).not.toContain('sk-tashizan-giri');
  answer(starter[0]!);
  expect(game.player.skills).toContain('sk-tashizan-giri');
  const addition = unit('tashizan').filter(
    (q) => assignedSkillForQuestion('sansu', q.id) === 'sk-tashizan-giri',
  );
  answer(addition[0]!);
  answer(addition[0]!);
  expect(game.progress.counters['math-training:sk-tashizan-giri']).toBe(1);
  answer(addition[1]!);
  const editor = () =>
    heroSkillEditor(
      game,
      c,
      () => game,
      (next) => {
        game = next;
      },
    );
  expect(editor().levels?.['sk-tashizan-giri']).toBe(2);
  const required = ['tashizan', 'hikizan', 'kuriagari-kurisagari'].flatMap(unit);
  required.slice(0, -1).forEach((q) => answer(q));
  expect(game.player.skills).not.toContain('sk-math-1-08');
  answer(required.at(-1)!);
  expect(editor().onChange('charge', 0, 'sk-math-1-08')?.charge[0]).toBe('sk-math-1-08');
});
