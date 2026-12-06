// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { loadContent, type FileReader } from '../../src/core/content/loader';
import { createNewGame } from '../../src/core/state/newGame';
import type { QuestionBase, QuestionQuery } from '../../src/questions/contracts';
import { ask, askById, MasteryStore, QuestionBank } from '../../src/questions/engine';
import { requireRenderer } from '../../src/questions/renderers/registry';
import { runBattleQuestion } from '../../src/scenes/battle/questionFlow';
import { buildAskEnv } from '../../src/scenes/shared/askEnv';
const read: FileReader = async (path) => JSON.parse(readFileSync('content/' + path, 'utf8'));

afterEach(() => vi.restoreAllMocks());

it('通常戦闘は他教科を20問解いた後も未回答を優先し、練習・指定出題は元の選び方を使う', async () => {
  const game = createNewGame({ name: 'ハル', grade: 1 });
  const data = await loadContent(read);
  const { bank: firstGrade } = await QuestionBank.load(data.questionFilesByGrade!['1']!, read);
  const prior = 'sansu.g1.tashizan.0001';
  const fresh = 'sansu.g1.tashizan.0002';
  const bank = new QuestionBank();
  bank.add(firstGrade.get(prior)!);
  bank.add(firstGrade.get(fresh)!);
  const others = firstGrade
    .subject('kokugo')
    .filter((q) => q.type === 'choice')
    .slice(0, 20);
  expect(others).toHaveLength(20);
  for (const question of others) bank.add(question);

  // Only the learner's response is simulated. Use the real picker, persistence update and renderer dispatch.
  const answer = async ({ question }: { question: QuestionBase }) => ({
    questionId: question.id,
    score: 0.5,
    timeMs: 2_000,
    attempts: 1,
  });
  for (const type of new Set(bank.all().map((q) => q.type)))
    vi.spyOn(requireRenderer(type), 'mount').mockImplementation(answer);

  const query: QuestionQuery = { subject: 'sansu', gradeRange: [1, 1] };
  function options(state = game) {
    return {
      gs: state,
      getGame: () => state,
      bank,
      mastery: new MasteryStore(state.learning.mastery),
      content: data,
      host: document.createElement('div'),
      rng: { next: () => 0 },
      speak: () => {},
    };
  }
  const review = buildAskEnv({ ...options(), reason: 'review', practice: true });
  await askById(review, prior);
  for (const question of others) await askById(review, question.id);
  expect(game.learning.recent).not.toContain(prior);

  // With the same history and RNG, both ordinary practice and scripted battles keep their established ordering.
  const practice = buildAskEnv({ ...options(structuredClone(game)), reason: 'review', practice: true });
  expect((await ask(practice, query)).questionId).toBe(prior);
  for (const [mode, expected] of [
    ['scripted', prior],
    ['skill-driven', fresh],
  ] as const) {
    const state = structuredClone(game);
    const port = { show: vi.fn(), hide: vi.fn() };
    const result = await runBattleQuestion({
      ...options(state),
      query,
      questionRule: { mode },
      title: 'たしざんぎり',
      subject: 'sansu',
      hint: '',
      port,
    });
    expect(state.learning.attempts.at(-1)?.questionId).toBe(expected);
    expect(result).toEqual({ score: 0.5, timeMs: 2_000, timeLimitMs: expect.any(Number), attempts: 1 });
    expect(port.hide).toHaveBeenCalledOnce();
  }
  // Opening an explicit review question must keep its ID, even with an unanswered question available.
  expect((await askById(review, prior)).questionId).toBe(prior);
});
