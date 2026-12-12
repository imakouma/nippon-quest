// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { MAX_ATTEMPT_HISTORY } from '../../src/core/learning';
import { exportGameJson, MAX_GAME_IMPORT_CHARS } from '../../src/core/state/serialization';
import {
  askFirst,
  buildAskEnv,
  recordLearningResult,
  relaxedQueries,
  type AskEnvOptions,
} from '../../src/scenes/shared/askEnv';
import type { QuestionBase, QuestionQuery, QuestionResult } from '../../src/questions/contracts';
import type { ContentIndex } from '../../src/core/content/loader';
import { MasteryStore, QuestionBank } from '../../src/questions/engine';
import { LEARNING_FRAGMENT_ID } from '../../src/core/progression/learningRewards';

describe('問題結果の学習状態への記録', () => {
  it('非同期回答を古い状態へ記録しないため、最新版の取得方法を必須にする', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);

    expect(() =>
      buildAskEnv({
        host: document.createElement('div'),
        gs: game,
        content: {
          settings: {
            timeLimitSecByGrade: { '1': 20 },
            recentQuestionWindow: 10,
            adaptiveWeakUnitRatio: 0.5,
          },
        } as unknown as ContentIndex,
        bank: new QuestionBank(),
        mastery: new MasteryStore(game.learning.mastery),
        rng: { next: () => 0 },
        speak: () => {},
      } as unknown as AskEnvOptions),
    ).toThrow('getGame');
  });

  it('無制限設定は練習にだけ適用する', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.settings.practiceUnlimitedTime = true;
    const options: AskEnvOptions = {
      host: document.createElement('div'),
      gs: game,
      content: {
        settings: { timeLimitSecByGrade: { '1': 20 }, recentQuestionWindow: 10, adaptiveWeakUnitRatio: 0.5 },
      } as unknown as ContentIndex,
      bank: new QuestionBank(),
      mastery: new MasteryStore(game.learning.mastery),
      rng: { next: () => 0 },
      speak: () => {},
      getGame: () => game,
    };
    expect(buildAskEnv({ ...options, practice: true }).unlimitedTime).toBe(true);
    expect(buildAskEnv({ ...options, reason: 'battle' })).toMatchObject({
      unlimitedTime: false,
      battleTiming: true,
    });
    expect(buildAskEnv(options)).toMatchObject({ unlimitedTime: false, battleTiming: false });
  });

  it('回答履歴と更新時刻を同じ時点へ進める', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const question: QuestionBase = {
      id: 'sansu.g1.tashizan.0001',
      type: 'choice',
      subject: 'sansu',
      grade: 1,
      unit: 'sansu.g1.tashizan',
      payload: {},
    };
    const result: QuestionResult = {
      questionId: question.id,
      score: 1,
      timeMs: 800,
      attempts: 1,
    };

    const event = recordLearningResult(game, question, result, 900, 1_000, 'battle');

    expect(game.learning.attempts).toEqual([event]);
    expect(game.updatedAt).toBe(1_000);
  });

  it('解答履歴は直近分だけを保持し、長期プレイでセーブを肥大化させない', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const question: QuestionBase = {
      id: 'sansu.g1.tashizan.0001',
      type: 'choice',
      subject: 'sansu',
      grade: 1,
      unit: 'sansu.g1.tashizan',
      payload: {},
    };
    const result: QuestionResult = {
      questionId: question.id,
      score: 1,
      timeMs: 800,
      attempts: 1,
    };
    const oldest = recordLearningResult(game, question, result, 900, 1_000, 'battle');
    while (game.learning.attempts.length < MAX_ATTEMPT_HISTORY) {
      const sequence = game.learning.attempts.length;
      game.learning.attempts.push({ ...oldest, id: `old-${sequence}` });
    }

    const latest = recordLearningResult(game, question, result, 1_900, 2_000, 'review');

    expect(game.learning.attempts).toHaveLength(MAX_ATTEMPT_HISTORY);
    expect(game.learning.attempts).not.toContain(oldest);
    expect(game.learning.attempts.at(-1)).toBe(latest);
    expect(latest.id).toBe(`2000-${question.id}-${MAX_ATTEMPT_HISTORY}`);
    expect(exportGameJson(game).length).toBeLessThan(MAX_GAME_IMPORT_CHARS);
  });

  it('正答すると設定量だけかしこさが成長し、上限を超えない', () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    game.player.bonusWis = 1.95;
    const question: QuestionBase = {
      id: 'sansu.g1.tashizan.0001',
      type: 'choice',
      subject: 'sansu',
      grade: 1,
      unit: 'sansu.g1.tashizan',
      payload: {},
    };
    const result: QuestionResult = {
      questionId: question.id,
      score: 1,
      timeMs: 800,
      attempts: 1,
    };

    recordLearningResult(game, question, result, 900, 1_000, 'battle', {
      minScore: 0.8,
      perCorrect: 0.1,
      maxBonus: 2,
    });

    expect(game.player.bonusWis).toBe(2);
  });

  it('長い問題の途中で状態が差し替わっても、回答を最新版へ記録する', () => {
    const stale = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const latest = structuredClone(stale);
    latest.learning.playSecondsByDate['2026-10-08'] = 60;
    const question: QuestionBase = {
      id: 'sansu.g1.tashizan.0001',
      type: 'choice',
      subject: 'sansu',
      grade: 1,
      unit: 'sansu.g1.tashizan',
      payload: {},
    };
    const result: QuestionResult = {
      questionId: question.id,
      score: 0.5,
      timeMs: 800,
      attempts: 1,
    };
    const mastery = new MasteryStore(stale.learning.mastery);
    const env = buildAskEnv({
      host: document.createElement('div'),
      gs: stale,
      content: {
        settings: {
          timeLimitSecByGrade: { '1': 20 },
          recentQuestionWindow: 10,
          adaptiveWeakUnitRatio: 0.5,
        },
      } as unknown as ContentIndex,
      bank: new QuestionBank(),
      mastery,
      rng: { next: () => 0 },
      speak: () => {},
      getGame: () => latest,
    });

    // ask() は onResult の直前に、問題開始時の MasteryStore へ記録する。
    mastery.record(question.unit, result, 950);
    stale.learning.recent.push(question.id);
    stale.learning.mistakes.push(question.id);
    env.onResult?.(question, result, 900);

    expect(latest.learning.attempts).toHaveLength(1);
    expect(latest.learning.mastery[question.unit]).toMatchObject({ n: 1, value: 0.5 });
    expect(latest.learning.recent).toEqual([question.id]);
    expect(latest.learning.mistakes).toEqual([question.id]);
    expect(latest.learning.playSecondsByDate['2026-10-08']).toBe(60);
    expect(stale.learning.attempts).toHaveLength(0);
  });

  it('回答時点の習熟とまちがい直しを同時に素材へ反映する', () => {
    const stale = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const question: QuestionBase = {
      id: 'sansu.g1.tashizan.0003',
      type: 'choice',
      subject: 'sansu',
      grade: 1,
      unit: 'sansu.g1.tashizan',
      payload: {},
    };
    stale.learning.mastery[question.unit] = { value: 0.75, n: 2, lastAt: 800 };
    stale.learning.correctedRewardQuestionIds = ['sansu.g1.tashizan.0001', 'sansu.g1.tashizan.0002'];
    stale.learning.mistakes = [question.id];
    const latest = structuredClone(stale);
    const mastery = new MasteryStore(stale.learning.mastery);
    const env = buildAskEnv({
      host: document.createElement('div'),
      gs: stale,
      content: {
        settings: {
          timeLimitSecByGrade: { '1': 20 },
          recentQuestionWindow: 10,
          adaptiveWeakUnitRatio: 0.5,
        },
      } as unknown as ContentIndex,
      bank: new QuestionBank(),
      mastery,
      rng: { next: () => 0 },
      speak: () => {},
      getGame: () => latest,
    });
    const result: QuestionResult = {
      questionId: question.id,
      score: 1,
      timeMs: 800,
      attempts: 1,
    };
    const notices: unknown[] = [];
    const onReward = (event: Event) => notices.push((event as CustomEvent).detail);
    window.addEventListener('nq:learning-reward', onReward);

    mastery.record(question.unit, result, 950);
    env.onResult?.(question, result, 900);
    window.removeEventListener('nq:learning-reward', onReward);

    expect(latest.inventory[LEARNING_FRAGMENT_ID]).toBe(2);
    expect(latest.learning.masteredRewardUnits).toEqual([question.unit]);
    expect(latest.learning.correctedRewardQuestionIds).toHaveLength(3);
    expect(notices).toEqual([{ earned: 2, reasons: ['mastery', 'correction'] }]);
  });
});

describe('イベントでの出題条件の緩和', () => {
  it('候補がないときは指定学年と全学年だけを検索し、乱数を消費しない', async () => {
    const game = createNewGame({ name: 'ハル', grade: 1 }, 100);
    const bank = new QuestionBank();
    const subject = vi.spyOn(bank, 'subject');
    const next = vi.fn(() => 0);
    const env = buildAskEnv({
      host: document.createElement('div'),
      gs: game,
      getGame: () => game,
      content: {
        settings: { timeLimitSecByGrade: { '1': 20 }, recentQuestionWindow: 10, adaptiveWeakUnitRatio: 0.5 },
      } as unknown as ContentIndex,
      bank,
      mastery: new MasteryStore(game.learning.mastery),
      rng: { next },
      speak: () => {},
    });
    expect(await askFirst(env, relaxedQueries({ subject: 'sansu', gradeRange: [1, 1] }))).toBeNull();
    expect(subject).toHaveBeenCalledTimes(4);
    expect(next).not.toHaveBeenCalled();
  });

  it('単元やタイプ、タグ、学年は元の順で外す', () => {
    const plain: QuestionQuery = { subject: 'sansu', gradeRange: [3, 3] };
    const withTags = { ...plain, tags: ['assigned:skill'] };
    const specific = { ...withTags, type: 'choice', units: ['unit'] };
    expect(relaxedQueries(specific)).toEqual([specific, withTags, plain, { ...plain, gradeRange: [1, 6] }]);
    const full: QuestionQuery = { subject: 'sansu', gradeRange: [1, 6], tags: [] };
    expect(relaxedQueries(full)).toEqual([full]);
  });
});
