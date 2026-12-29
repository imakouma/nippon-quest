// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadContent, type FileReader } from '../../src/core/content/loader';
import { createNewGame } from '../../src/core/state/newGame';
import { canonicalUnitId } from '../../src/core/learning/unitAliases';
import { buildAskEnv, recordLearningResult } from '../../src/scenes/shared/askEnv';
import { MasteryStore, QuestionBank } from '../../src/questions/engine';
import { syncMathRoadmap } from '../../src/core/progression/mathRoadmap';
import { migrate } from '../../src/core/state/migrations';
import { setDictionary } from '../../src/ui/i18n';
import { showLearningRewardNotice, type LearningRewardNotice } from '../../src/ui/learningRewardNotice';
import questionUnits from '../../content/math-roadmap-questions.json';
import ja from '../../content/i18n/ja.json';
import { assignedSkillForQuestion } from '../../src/core/progression/subjectSkillAssignments';
import { heroSkillEditor } from '../../src/scenes/overworld/heroSkillEditor';
import type { QuestionBase } from '../../src/questions/contracts';

const read: FileReader = async (path) => JSON.parse(readFileSync('content/' + path, 'utf8'));
const playable = loadContent(read);

it('requires a perfect answer to every problem in each designated unit to grow addition and unlock its successor', async () => {
  const c = await playable;
  const { bank } = await QuestionBank.load(c.questionFilesByGrade!['1']!, read);
  const math = bank.subject('sansu');
  let game = createNewGame({ name: 'ハル', grade: 1 }, 100);
  const answer = (q: QuestionBase, score = 1) =>
    recordLearningResult(game, q, { questionId: q.id, score, timeMs: 100, attempts: 1 }, 1, 2, 'battle');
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
  expect(game.progress.counters['addition-perfect:' + addition[0]!.id]).toBe(1);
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
  expect(editor().levels?.['sk-tashizan-giri']).toBe(1);
  const remaining = unit('tashizan').filter((q) => q.id !== addition[0]!.id && q.id !== addition[1]!.id);
  remaining.slice(0, -1).forEach((q) => answer(q));
  const finalAddition = remaining.at(-1)!;
  answer(finalAddition, 0.5);
  expect(editor().levels?.['sk-tashizan-giri']).toBe(1);
  expect(game.player.skills).not.toContain('sk-math-1-08');
  answer(finalAddition);
  expect(editor().levels?.['sk-tashizan-giri']).toBe(2);
  expect(editor().onChange('charge', 0, 'sk-math-1-08')?.charge[0]).toBe('sk-math-1-08');
  const subtraction = unit('hikizan');
  subtraction.slice(0, -1).forEach((q) => answer(q));
  expect(editor().levels?.['sk-math-1-08']).toBe(1);
  answer(subtraction.at(-1)!);
  expect(editor().levels?.['sk-math-1-08']).toBe(2);
});

it.each(['battle', 'review'] as const)(
  '最後の満点で習得・昇級を通知し、%sの終了前に保存できる',
  async (reason) => {
    const c = await playable;
    const { bank } = await QuestionBank.load(c.questionFilesByGrade!['1']!, read);
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const finalUnit = 'sansu.g1.kuriagari-kurisagari';
    const last = questionUnits[finalUnit].at(-1)!;
    for (const unit of [
      'sansu.g1.legacy-math-1-1',
      'sansu.g1.tashizan',
      'sansu.g1.hikizan',
      'sansu.g1.kazu-20',
      finalUnit,
    ] as const) {
      for (const q of questionUnits[unit])
        if (q !== last) game.progress.counters['addition-perfect:' + q] = 1;
    }
    syncMathRoadmap(game);
    const question = bank.subject('sansu').find((q) => q.id === last)!;
    const env = buildAskEnv({
      host: document.createElement('div'),
      gs: game,
      getGame: () => game,
      content: c,
      bank,
      mastery: new MasteryStore(game.learning.mastery),
      rng: { next: () => 0 },
      speak: () => {},
      reason,
    });
    const answer = () =>
      env.onResult!(question, { questionId: last, score: 1, timeMs: 200, attempts: 1 }, Date.now() - 200);
    const events = vi.spyOn(window, 'dispatchEvent');
    try {
      answer();
      const sent = events.mock.calls.map(([e]) => e as CustomEvent);
      const saved = migrate(sent.find((e) => e.type === 'nq:learning-changed')!.detail).state;
      expect(saved.player.skills).toContain('sk-math-1-08');
      expect(saved.progress.counters['math-level:sk-tashizan-giri']).toBe(4);
      const reward = sent.find((e) => e.type === 'nq:learning-reward')!.detail as LearningRewardNotice;
      const layer = document.createElement('div');
      setDictionary(ja);
      vi.useFakeTimers();
      showLearningRewardNotice(layer, reward);
      const pages: string[] = [];
      for (let i = 0; i <= reward.skills!.length && layer.firstElementChild; i++) {
        pages.push(layer.querySelector('[role=status]')!.textContent!);
        vi.advanceTimersByTime(4_000);
      }
      expect(layer.childElementCount).toBe(0);
      const text = pages.join('\n');
      expect(text).toContain('「たしざんぎり」が Lv4に あがった！');
      expect(text).toContain('「プラスマイナスダンス」が Lv3に あがった！');
      events.mockClear();
      answer();
      expect(events.mock.calls.some(([e]) => e.type === 'nq:learning-reward')).toBe(false);
    } finally {
      vi.useRealTimers();
      events.mockRestore();
    }
  },
);
