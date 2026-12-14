import { describe, expect, it, vi } from 'vitest';
import { curriculumGraph } from '../../src/core/learning';
import { createNewGame } from '../../src/core/state/newGame';
import { innRest } from '../../src/core/progression/town';
import type { QuestionBank } from '../../src/questions/engine';
import { buildReviewQueue, clearReviewedMistake } from '../../src/scenes/overworld/reviewQueue';

const knownIds = new Set(curriculumGraph.questionLinks.map((link) => link.questionId));
const bank = {
  get: (id: string) => (knownIds.has(id) ? { id } : undefined),
} as unknown as QuestionBank;

describe('宿屋の復習キュー', () => {
  it('正解した問題をまちがいから外し、更新時刻を進める', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 }, 100);
    game.learning.mistakes = ['first', 'second'];

    const next = clearReviewedMistake(game, 'first', 200);

    expect(next.learning.mistakes).toEqual(['second']);
    expect(next.updatedAt).toBe(200);
    expect(game.learning.mistakes).toEqual(['first', 'second']);
  });

  it('復習後に宿泊しても、解消したまちがいを戻さない', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 }, 100);
    game.learning.mistakes = ['first'];
    const reviewed = clearReviewedMistake(game, 'first', 200);

    const rested = innRest(reviewed, { hp: 40, mp: 10 }, { map: 'aomori-town', x: 8, y: 8 }, 0, 300);

    expect(rested.state.learning.mistakes).toEqual([]);
    expect(rested.state.updatedAt).toBe(300);
  });

  it('最優先候補が未読込ならバンク内の診断問題を選ぶ', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 });
    game.learning.mistakes = ['sansu.g1.tashizan.0002'];
    game.learning.attempts.push({
      id: 'attempt-1',
      profileId: 'local',
      questionId: 'sansu.g1.tashizan.0002',
      presentedAt: 1,
      answeredAt: 2,
      firstAnswer: 'b',
      finalAnswer: 'b',
      score: 0,
      timeMs: 1,
      attempts: 1,
      hintsUsed: 0,
      timedOut: false,
      reason: 'battle',
      appVersion: 'test',
    });

    const failure = game.learning.attempts[0]!;
    const history = Array.from({ length: 5_000 }, (_, i) => ({ ...failure, id: String(i) }));
    history[4_999]!.questionId = 'no-diagnosis-link';
    const historyReads: number[] = [];
    game.learning.attempts = new Proxy(history, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) historyReads.push(Number(key));
        return Reflect.get(target, key, receiver);
      },
    });
    const queue = buildReviewQueue(game, bank, 2);
    expect(historyReads).toEqual([4_999, 4_998]);
    expect(queue[0]).toBe('sansu.g1.tashizan.0002');
    expect(queue[1]).toBeTruthy();
    expect(queue[1]).not.toBe(queue[0]);
    const get = vi.fn((id: string) => (id === queue[1] ? undefined : bank.get(id)));
    const availableQueue = buildReviewQueue(
      game,
      Object.assign(Object.create(bank) as typeof bank, { get }),
      2,
    );
    expect(availableQueue).toEqual([queue[0], 'sansu.g1.tashizan.0006']);
    const unrelated = curriculumGraph.questionLinks.find(({ questionId }) => questionId.startsWith('eigo.'))!;
    expect(get).not.toHaveBeenCalledWith(unrelated.questionId);
    expect(get.mock.calls.length).toBeLessThan(curriculumGraph.questionLinks.length);
  });

  it('復習済みの誤答そのものを診断問題として出さない', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 });
    const source = 'sansu.g1.data.0002';
    const other = 'sansu.g1.data.0001';
    game.learning.mistakes = [source];
    game.learning.attempts.push({
      id: 'attempt-1',
      profileId: 'local',
      questionId: 'sansu.g1.data.0002',
      presentedAt: 1,
      answeredAt: 2,
      score: 0,
      timeMs: 1,
      attempts: 1,
      hintsUsed: 0,
      timedOut: false,
      reason: 'battle',
      appVersion: 'test',
    });
    const reviewed = clearReviewedMistake(game, source, 3);
    const availableBank = {
      get: (id: string) => (id === source || id === other ? bank.get(id) : undefined),
    } as unknown as QuestionBank;

    expect(buildReviewQueue(reviewed, availableBank, 3)).toEqual([other]);
  });

  it('誤答で3枠が埋まる場合だけ期限候補の計算を省く', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 });
    const ids = [...knownIds].slice(0, 3);
    let reads = 0;
    game.learning.conceptStates = new Proxy(game.learning.conceptStates, {
      get(target, key, receiver) {
        reads += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    game.learning.mistakes = [ids[0]!, ids[0]!, ...ids.slice(1)];
    expect(buildReviewQueue(game, bank, 2)).toEqual(ids);
    expect(reads).toBe(0);

    game.learning.mistakes = ids.slice(0, 2);
    expect(buildReviewQueue(game, bank, 2)).toEqual(ids.slice(0, 2));
    expect(reads).toBeGreaterThan(0);
  });

  it('候補に加えられる誤答は問題バンクを一度だけ参照する', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 });
    const ids = [...knownIds].slice(0, 3);
    game.learning.mistakes = ['missing', ...ids];
    const get = vi.fn((id: string) => bank.get(id));
    const countedBank = { get } as unknown as QuestionBank;
    expect(buildReviewQueue(game, countedBank, 2)).toEqual(ids);
    expect(get.mock.calls).toEqual(game.learning.mistakes.map((id) => [id]));
  });

  it('問題バンクに無い候補を出さない', () => {
    const game = createNewGame({ name: 'テスト', grade: 1 });
    game.learning.mistakes = ['missing'];
    expect(buildReviewQueue(game, bank, 2)).toEqual([]);
  });
});
