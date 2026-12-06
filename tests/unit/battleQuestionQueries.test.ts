import { describe, expect, it } from 'vitest';
import type { Skill } from '../../src/core/content/schemas';
import { createNewGame } from '../../src/core/state/newGame';
import { exportGameJson, importGameJson } from '../../src/core/state/serialization';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';
import { unitProgress } from '../../src/core/progression/subjectRoadmap';
import unitQuestions from '../../content/subject-roadmap-questions.json';
import {
  battleQuestionStatus,
  musubiDamaQuestionQuery,
  questionQueryForSkill,
  recruitQuestionQuery,
} from '../../src/scenes/battle/questionQueries';
import { filterCandidates, QuestionBank } from '../../src/questions/engine';
import { read } from './helpers';
import { selectMusubiDamaQuestion } from '../../src/scenes/battle/musubiDamaFlow';

const skill = {
  id: 'sk-test',
  subject: 'sansu',
  gradeRange: [2, 4],
  questionTags: ['theme:test'],
  unitHint: ['sansu.g2.kuku'],
} as Skill;

describe('バトル問題の問い合わせ', () => {
  it('詳細履歴を整理した後も、ロードマップの満点と未満点の問題を覚えている', () => {
    const game = createNewGame({ name: 'ハル', grade: 3 });
    const unit = 'rika.g3.legacy-cur-1503-01';
    const [first, second, third] = unitQuestions[unit] as [string, string, string, ...string[]];
    function answer(id: string, score: number) {
      const question = { id, subject: 'rika', unit, type: 'choice', grade: 3, payload: {} } as const;
      recordLearningResult(
        game,
        question,
        { questionId: id, score, timeMs: 10, attempts: 1 },
        0,
        10,
        'battle',
      );
    }
    answer(first, 1);
    answer(first, 0);
    answer(second, 0.5);
    const attempts = [
      game.learning.attempts[0]!,
      ...Array.from({ length: 4_999 }, () => game.learning.attempts[2]!),
    ];
    let reads = 0;
    const history = new Proxy(attempts, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    const withHistory = {
      ...game,
      learning: { ...game.learning, attempts: history },
    };
    const liveStatus = battleQuestionStatus(withHistory, 'rika');
    expect([liveStatus(first), liveStatus(second), liveStatus(third)]).toEqual([
      'perfect',
      'imperfect',
      'unanswered',
    ]);
    expect(reads).toBe(5_000);
    game.learning.attempts = [];
    game.learning.recent = [];
    const reloaded = importGameJson(exportGameJson(game));
    const status = battleQuestionStatus(reloaded, 'rika');
    expect([status(first), status(second), status(third)]).toEqual(['perfect', 'imperfect', 'unanswered']);
    expect(unitProgress(reloaded, 'rika').get(unit)).toMatchObject({ total: 12, left: 11 });
  });

  it('通常スキルは定義済みの学年・タグをそのまま使う', () => {
    expect(questionQueryForSkill({ skill, grade: 3, uniqueSkillIds: [], hasCandidate: () => false })).toEqual(
      { subject: 'sansu', gradeRange: [2, 4], tags: ['theme:test'], units: ['sansu.g2.kuku'] },
    );
  });

  it('固有スキルは候補のある最も狭い学年範囲を使い、仲間化は県タグを付ける', () => {
    const query = questionQueryForSkill({
      skill,
      grade: 3,
      uniqueSkillIds: ['sk-test'],
      hasCandidate: (candidate) =>
        candidate.gradeRange[0] === 1 &&
        candidate.gradeRange[1] === 3 &&
        candidate.units?.[0] === 'sansu.g2.kuku',
    });
    expect(query.gradeRange).toEqual([1, 3]);
    expect(recruitQuestionQuery(skill, 'aomori').tags).toEqual(['prefecture:aomori']);
  });

  it('むすび玉はプレイヤーの学年と敵の県に合わせる', () => {
    expect(musubiDamaQuestionQuery('sansu', 3, 'aomori')).toEqual({
      subject: 'sansu',
      gradeRange: [2, 3],
      tags: ['prefecture:aomori'],
    });
    expect(musubiDamaQuestionQuery('kokugo', 1, 'iwate').gradeRange).toEqual([1, 1]);
  });

  it('県タグが一致する教科を優先し、なければ習得わざの教科で出す', async () => {
    const { bank } = await QuestionBank.load(
      ['questions/kokugo/g1/tsutaeru/set-001.json', 'questions/sansu/g1/tashizan/set-001.json'],
      read,
    );
    const options = {
      skillIds: ['sk-test'],
      skills: new Map([['sk-test', { ...skill, subject: 'kokugo' } as Skill]]),
      grade: 1 as const,
      candidates: (query: Parameters<typeof filterCandidates>[1]) => filterCandidates(bank, query),
    };

    expect(selectMusubiDamaQuestion({ ...options, areaId: 'aomori' })).toMatchObject({
      subject: 'sansu',
      gradeRange: [1, 1],
      tags: ['prefecture:aomori'],
    });
    expect(selectMusubiDamaQuestion({ ...options, areaId: 'unknown-area' })?.subject).toBe('kokugo');
  });
});
