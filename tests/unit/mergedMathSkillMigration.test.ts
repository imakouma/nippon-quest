import { describe, expect, it } from 'vitest';
import mathSkills from '../../content/math-skills.json';
import stages from '../../content/math-skill-level-units.json';
import questions from '../../content/math-roadmap-questions.json';
import { attemptEventSchema } from '../../src/core/learning/state';
import { assignedSkillForQuestion } from '../../src/core/progression/subjectSkillAssignments';
import { skillSchema } from '../../src/core/content/schemas';
import {
  assignedTrainingLevel,
  trainedAssignedSkill,
} from '../../src/core/progression/assignedSkillTraining';
import {
  mathRoadmapProgress,
  mathUnitProgress,
  recordMathPerfect,
} from '../../src/core/progression/mathRoadmap';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';

const legacy = () => ({ ...createNewGame({ name: 'ハル', grade: 4 }), schemaVersion: 17 });
const key = (id: string) => 'math-level:' + id;
const skill = (id: string) => skillSchema.parse(mathSkills.find((s) => s.id === id));
const pairs = [
  { lower: 'sk-math-2-06', upper: 'sk-math-3-08', oldPowers: [100, 150], curve: [78, 96, 114, 132, 150] },
  {
    lower: 'sk-math-3-04',
    upper: 'sk-math-4-abacus',
    oldPowers: [125, 215],
    curve: [97, 121, 144, 168, 191, 215],
  },
  { lower: 'sk-math-3-12', upper: 'sk-math-4-07', oldPowers: [100, 150], curve: [78, 96, 114, 132, 150] },
];
const abacus = 'sk-math-3-04';
const bank: Record<string, string[]> = questions;

describe('算数の単元と技を統合した v18 セーブ', () => {
  it.each(pairs)(
    '$lower は低学年の初期威力から両技の最大まで伸び、旧各Lvの威力・命中と習得を保つ',
    ({ lower, upper, oldPowers, curve }) => {
      const current = skill(lower);
      expect(stages[lower as keyof typeof stages]).toHaveLength(curve.length - 1);
      expect(curve.map((_, i) => trainedAssignedSkill(current, { [key(lower)]: i + 1 }).power)).toEqual(
        curve,
      );
      for (const [index, id] of [lower, upper].entries()) {
        for (const rank of [1, 2, 3, 4]) {
          const old = legacy();
          old.player.skills.push(id);
          old.progress.counters[key(id)] = rank;
          const game = migrate(old).state;
          const trained = trainedAssignedSkill(current, game.progress.counters);
          expect(game.player.skills.filter((s) => s === lower || s === upper)).toEqual([lower]);
          expect(trained.power).toBeGreaterThanOrEqual(
            Math.round((oldPowers[index]! * (28 + 3 * rank)) / 40),
          );
          expect(trained.accuracy).toBeGreaterThanOrEqual(84 + rank * 4);
          expect(assignedTrainingLevel(current, game.progress.counters)).toBeGreaterThanOrEqual(rank);
          expect(game.progress.counters[key(upper)]).toBeUndefined();
          expect(migrate(game).state).toEqual(game);
        }
      }
    },
  );

  it.each([1, 2, 3, 4])(
    '統合対象外の全算数技も旧Lv%sの威力と命中率を下回らず、ハンマーはそのまま',
    (rank) => {
      const old = legacy();
      const ids = Object.keys(stages).filter((id) => !pairs.some((p) => p.lower === id));
      for (const id of ids) {
        if (!old.player.skills.includes(id)) old.player.skills.push(id);
        old.progress.counters[key(id)] = rank;
      }
      const game = migrate(old).state;
      for (const id of ids) {
        const raw = skill(id);
        const trained = trainedAssignedSkill(raw, game.progress.counters);
        if (id === 'sk-math-3-03') {
          expect(assignedTrainingLevel(raw, game.progress.counters)).toBe(rank);
          expect(trained.power).toBe(120 + 20 * (rank - 1));
        } else {
          expect(trained.power, id).toBeGreaterThanOrEqual(Math.round((raw.power * (28 + 3 * rank)) / 40));
          expect(trained.accuracy, id).toBeGreaterThanOrEqual((raw.accuracy ?? 100) - 4 * (4 - rank));
        }
      }
    },
  );

  it('既得Lvの先の1単元で昇級でき、実際に解いた問題だけが学校の単元に記録される', () => {
    const old = legacy(),
      id = 'sk-math-2-06';
    old.player.skills.push(id, 'sk-math-3-08');
    old.progress.counters[key(id)] = 2;
    old.progress.counters[key('sk-math-3-08')] = 1;
    old.progress.counters['math-training:' + id] = 2;
    old.progress.counters['math-training:sk-math-3-08'] = 3;
    const nextUnit = stages[id][3]![0]!;
    const ids = bank[nextUnit]!;
    old.progress.counters['addition-perfect:' + ids[0]] = 1;
    const game = migrate(old).state;
    expect(game.progress.counters['math-training:' + id]).toBe(3);
    expect(game.progress.counters['math-training:sk-math-3-08']).toBeUndefined();
    expect(game.player.skills.filter((s) => s === id)).toHaveLength(1);
    const row = mathRoadmapProgress(game).find((s) => s.id === id)!;
    expect(row).toMatchObject({
      level: 4,
      nextLevel: 5,
      levelNeeds: [{ unit: nextUnit, left: ids.length - 1 }],
    });
    for (const unit of stages[id].slice(0, 3).flat()) {
      expect(mathUnitProgress(game).get(unit)?.left).toBe(bank[unit]!.length);
    }
    for (const q of ids.slice(1, -1)) game.progress.counters['addition-perfect:' + q] = 1;
    expect(recordMathPerfect(game, ids.at(-1)!)).toContainEqual({ id, level: 5, learned: false });
    expect(recordMathPerfect(game, ids.at(-1)!)).toEqual([]);
  });

  it('旧そろばん問題の満点履歴を、問題そのものの実績として1度だけ引き継ぐ', () => {
    const old = legacy();
    const q = 'sansu.g4.legacy-math-4-6.soroban-add';
    const unit = 'sansu.g4.legacy-math-4-6';
    old.player.skills.push('sk-math-4-abacus');
    old.learning.attempts.push(
      attemptEventSchema.parse({
        id: 'old-answer',
        questionId: q,
        presentedAt: 1000,
        answeredAt: 1100,
        score: 1,
        timeMs: 100,
        attempts: 1,
        reason: 'battle',
        appVersion: 'v17',
      }),
    );
    expect(assignedSkillForQuestion('sansu', q)).toBe(abacus);
    const game = migrate(old).state;
    expect(game.learning.attempts).toEqual(old.learning.attempts);
    expect(game.progress.counters['addition-perfect:' + q]).toBe(1);
    expect(mathUnitProgress(game).get(unit)?.left).toBe(bank[unit]!.length - 1);
    expect(migrate(game).state).toEqual(game);
  });

  it('装備していない学習カウンターだけでは、持っていない技は覚えない', () => {
    const old = legacy();
    old.progress.counters['math-training:sk-math-4-abacus'] = 8;
    old.progress.counters[key('sk-math-4-abacus')] = 4;
    expect(migrate(old).state.player.skills).not.toContain(abacus);
  });

  it.each([
    { charge: ['sk-kuku-rush'], expected: ['sk-kuku-rush', abacus] },
    { charge: ['sk-math-4-abacus', 'sk-kuku-rush'], expected: [abacus, 'sk-kuku-rush'] },
    { charge: ['sk-kuku-rush', 'sk-burst-sansu'], expected: ['sk-kuku-rush', 'sk-burst-sansu'] },
  ])('旧そろばんの通常装備と既存のチャージ枠 $charge を引き継ぐ', ({ charge, expected }) => {
    const old = legacy();
    old.player.skills.push(abacus, ...charge);
    old.player.skillLoadout = { normal: ['sk-kazoe-giri', abacus], charge };
    const game = migrate(old).state;
    expect(skill(abacus).costGauge).toBe(50);
    expect(game.player.skillLoadout).toEqual({ normal: ['sk-kazoe-giri'], charge: expected });
    expect(game.player.skills.filter((id) => id === abacus)).toHaveLength(1);
  });
});
