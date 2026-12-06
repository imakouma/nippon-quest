import { describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';
import {
  assignedTrainingLevel,
  trainedAssignedSkill,
} from '../../src/core/progression/assignedSkillTraining';
import { skillSchema } from '../../src/core/content/schemas';
import mathSkills from '../../content/math-skills.json';

import hammerStages from '../../content/math-skill-level-units.json';
import hammerUnlock from '../../content/math-skill-prerequisites.json';
import type { GameState } from '../../src/core/state/schema';
import roadmapQuestions from '../../content/math-roadmap-questions.json';
import { recordSubjectPerfect, subjectRoadmapProgress } from '../../src/core/progression/subjectRoadmap';
import { unitSkillLevelCap, unitTraining } from '../../src/core/progression/unitSkillTraining';

const id = 'sk-math-3-03';
const oldId = 'sk-math-4-multiply';
const skill = skillSchema.parse(mathSkills.find((s) => s.id === id));
const oldLevel = 'math-level:' + oldId;
const level = 'math-level:' + id;
const makeLegacy = () => ({ ...createNewGame({ name: 'ハル', grade: 4 }), schemaVersion: 16 });

const milestones = [
  'sansu.g3.legacy-math-3-1', // かけ算のおさらい
  'sansu.g3.legacy-math-3-11', // ×1けたの筆算
  'sansu.g3.legacy-math-3-17', // ×2けたの筆算
  'sansu.g4.legacy-math-4-8', // 計算のきまり
  'sansu.g4.legacy-math-4-12', // 小数×整数
  'sansu.g5.legacy-math-5-4', // 小数×小数
] as const;
const bank: Record<string, string[]> = roadmapQuestions;
const mark = (game: GameState, q: string) => {
  game.progress.counters['addition-perfect:' + q] = 1;
};
const progress = (game: GameState) => subjectRoadmapProgress(game, 'sansu').find((s) => s.id === id)!;

describe('かけざんハンマーの統合', () => {
  it('新規セーブでは、6単元を順に終えるたびに習得・成長してLv6に達する', () => {
    expect([hammerUnlock[id], ...hammerStages[id]]).toEqual(milestones.map((unit) => [unit]));
    const game = createNewGame({ name: 'ハル', grade: 3 });
    expect(game.player.skills).not.toContain(id);
    for (const [index, unit] of milestones.entries()) {
      const questions = bank[unit]!;
      for (const q of questions.slice(0, -1)) mark(game, q);
      const before = progress(game);
      expect(before.learned ? before.level : 0).toBe(index);
      const last = questions.at(-1)!;
      expect(recordSubjectPerfect(game, 'sansu', last)).toContainEqual({
        id,
        level: index + 1,
        learned: index === 0,
      });
      expect(recordSubjectPerfect(game, 'sansu', last)).toEqual([]);
      const trained = trainedAssignedSkill(skill, game.progress.counters);
      expect([trained.power, trained.accuracy]).toEqual([120 + 20 * index, Math.min(100, 88 + 4 * index)]);
    }
    expect(progress(game).nextLevel).toBeNull();
    expect(assignedTrainingLevel(skill, { [level]: 999 })).toBe(6);
  });

  it('後の単元を先に解いても、おさらいで習得し、×1けたの完了までLv1にとどまる', () => {
    const game = createNewGame({ name: 'ハル', grade: 5 });
    for (const unit of milestones.slice(2)) for (const q of bank[unit]!) mark(game, q);
    const early = migrate(game).state;
    expect(early.player.skills).not.toContain(id);
    const first = bank[milestones[0]]!;
    for (const q of first.slice(0, -1)) mark(early, q);
    expect(recordSubjectPerfect(early, 'sansu', first.at(-1)!)).toContainEqual({
      id,
      level: 1,
      learned: true,
    });
    expect(progress(early)).toMatchObject({ level: 1, nextLevel: 2, levelNeeds: [{ unit: milestones[1] }] });
  });

  it.each([4, 5, 6])('旧Lv4のまま保存したセーブでも、記録済みの単元数%sに応じて復元する', (count) => {
    const game = makeLegacy();
    game.player.skills.push(oldId);
    game.progress.counters[oldLevel] = 4;
    for (const unit of milestones.slice(0, count)) for (const q of bank[unit]!) mark(game, q);
    const normalized = migrate(game).state;
    expect(progress(normalized)).toMatchObject({ level: count, nextLevel: count === 6 ? null : count + 1 });
    expect(assignedTrainingLevel(skill, normalized.progress.counters)).toBe(count);
    expect(trainedAssignedSkill(skill, normalized.progress.counters).power).toBe(120 + 20 * (count - 1));
    expect(migrate(normalized).state).toEqual(normalized);
  });
  it('習得のみ・短い成長表でも保存値が実在しない段階にならない', () => {
    expect(unitSkillLevelCap([])).toBe(1);
    expect(unitTraining([], new Map(), true, 4).level).toBe(1);
    expect(unitSkillLevelCap([['u'], [], ['v']])).toBe(2);
  });
  it('累積要件を判定しても取得済みの単元を再検索しない', () => {
    const complete = { unit: 'u', total: 1, left: 0 };
    const incomplete = { unit: 'v', total: 1, left: 1 };
    const units = new Map([
      ['u', complete],
      ['v', incomplete],
    ]);
    const get = vi.spyOn(units, 'get');
    const stages = [['u'], ['v']];
    expect(unitTraining(stages, units, true, 1)).toMatchObject({
      level: 2,
      nextLevel: 3,
      levelNeeds: [complete, incomplete],
    });
    expect(get).toHaveBeenCalledTimes(2);
    expect(unitTraining(stages, units, true, 1, 'next-stage')).toMatchObject({
      level: 2,
      nextLevel: 3,
      levelNeeds: [incomplete],
    });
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
