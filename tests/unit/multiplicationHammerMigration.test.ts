import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';
import {
  assignedTrainingLevel,
  trainedAssignedSkill,
} from '../../src/core/progression/assignedSkillTraining';
import { skillSchema } from '../../src/core/content/schemas';
import mathSkills from '../../content/math-skills.json';

import hammerStages from '../../content/math-skill-level-units.json';
import roadmapQuestions from '../../content/math-roadmap-questions.json';
import { recordSubjectPerfect, subjectRoadmapProgress } from '../../src/core/progression/subjectRoadmap';
import { unitSkillLevelCap, unitTraining } from '../../src/core/progression/unitSkillTraining';

const id = 'sk-math-3-03';
const oldId = 'sk-math-4-multiply';
const skill = skillSchema.parse(mathSkills.find((s) => s.id === id));
const oldLevel = 'math-level:' + oldId;
const level = 'math-level:' + id;
const makeLegacy = () => ({ ...createNewGame({ name: 'ハル', grade: 4 }), schemaVersion: 16 });

describe('かけざんハンマーの統合', () => {
  it('旧版の最高レベルを保ち、追加の各段階は対応する単元の最後の満点で上がる', () => {
    const stages = hammerStages[id];
    expect(stages.length).toBeGreaterThan(3);
    const game = makeLegacy();
    game.player.skills.push(oldId);
    game.progress.counters[oldLevel] = 4;
    const normalized = migrate(game).state;
    const bank: Record<string, string[]> = roadmapQuestions;
    const mark = (question: string) => {
      normalized.progress.counters['addition-perfect:' + question] = 1;
    };
    for (const unit of stages.slice(0, 3).flat()) bank[unit]!.forEach(mark);
    let expected = 4;
    for (const group of stages.slice(3)) {
      const questions = group.flatMap((unit) => bank[unit]!);
      questions.slice(0, -1).forEach(mark);
      const before = subjectRoadmapProgress(normalized, 'sansu').find((s) => s.id === id)!;
      expect(before.level).toBe(expected);
      expect(before.levelNeeds.filter((s) => s.left > 0)).toHaveLength(1);
      expect(recordSubjectPerfect(normalized, 'sansu', questions.at(-1)!)).toContainEqual({
        id,
        level: ++expected,
        learned: false,
      });
      const trained = trainedAssignedSkill(skill, normalized.progress.counters);
      expect(trained.power).toBe(120 + 20 * (expected - 1));
      expect(trained.accuracy).toBe(100);
    }
    expect(assignedTrainingLevel(skill, migrate(normalized).state.progress.counters)).toBe(expected);
    expect(assignedTrainingLevel(skill, { [level]: 999 })).toBe(expected);
  });
  it('習得のみ・短い成長表でも保存値が実在しない段階にならない', () => {
    expect(unitSkillLevelCap([])).toBe(1);
    expect(unitTraining([], new Map(), true, 4).level).toBe(1);
    expect(unitSkillLevelCap([['u'], [], ['v']])).toBe(2);
  });
  it.each([
    [1, 2, 140],
    [2, 3, 160],
    [3, 4, 180],
    [4, 4, 180],
  ])('旧4年版Lv%sの威力を維持し、新Lv%sへ移す', (from, next, power) => {
    const game = makeLegacy();
    game.player.skills.push(oldId);
    game.progress.counters[oldLevel] = from;
    const normalized = migrate(game).state;
    expect(normalized.player.skills).toContain(id);
    expect(normalized.player.skills).not.toContain(oldId);
    expect(normalized.progress.counters[oldLevel]).toBeUndefined();
    expect(assignedTrainingLevel(skill, normalized.progress.counters)).toBe(next);
    expect(trainedAssignedSkill(skill, normalized.progress.counters).power).toBe(power);
    expect(migrate(normalized).state).toEqual(normalized);
  });
  it.each([
    [1, 120],
    [2, 140],
    [3, 160],
    [4, 180],
  ])('旧3年版だけを覚えたLv%sの威力は%s', (from, power) => {
    const game = makeLegacy();
    game.player.skills.push(id);
    game.progress.counters[level] = from;
    const normalized = migrate(game).state;
    expect(assignedTrainingLevel(skill, normalized.progress.counters)).toBe(from);
    expect(trainedAssignedSkill(skill, normalized.progress.counters).power).toBe(power);
  });
  it('両方を装備したセーブは高い方の段階を残し、問題の満点記録を保つ', () => {
    const game = makeLegacy();
    game.player.skills.push(oldId, id);
    game.player.skillLoadout = { normal: ['sk-kazoe-giri'], charge: [oldId, id] };
    game.progress.counters[oldLevel] = 1;
    game.progress.counters[level] = 4;
    const perfectKey = 'addition-perfect:sansu.g1.tashizan.0001';
    game.progress.counters[perfectKey] = 1;
    const normalized = migrate(game).state;
    expect(normalized.player.skills.filter((skillId) => skillId === id)).toHaveLength(1);
    expect(normalized.player.skillLoadout).toEqual({ normal: ['sk-kazoe-giri'], charge: [id] });
    expect(normalized.progress.counters[level]).toBe(4);
    expect(normalized.progress.counters[perfectKey]).toBe(1);
  });
  it('単元別レベル導入前の旧4年版を、過去の満点回数で引き継ぐ', () => {
    const game = makeLegacy();
    game.player.skills.push(oldId);
    delete game.progress.counters['math-unit-levels'];
    game.progress.counters['math-training:' + oldId] = 4;
    const normalized = migrate(game).state;
    expect(normalized.progress.counters[level]).toBe(4);
    expect(normalized.progress.counters['math-training:' + oldId]).toBeUndefined();
  });
});
