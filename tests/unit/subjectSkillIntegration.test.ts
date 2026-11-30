import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { battleQuestionQuery } from '../../src/scenes/battle/questionQuery';
import { questionQueryForSkill } from '../../src/scenes/battle/questionQueries';
import { loadContent } from '../../src/core/content/loader';
import { assignedSkillLevel, trainedAssignedSkill } from '../../src/core/progression/assignedSkillTraining';
import mathAssignments from '../../content/math-skill-assignments.json';
import englishAssignments from '../../content/eigo-skill-assignments.json';
import lifeAssignments from '../../content/seikatsu-skill-assignments.json';
import japaneseAssignments from '../../content/kokugo-skill-assignments.json';
import scienceAssignments from '../../content/rika-skill-assignments.json';
import socialAssignments from '../../content/shakai-skill-assignments.json';
import { createNewGame } from '../../src/core/state/newGame';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';
import { QuestionBank } from '../../src/questions/engine/bank';
import { filterCandidates } from '../../src/questions/engine/pick';
import type { QuestionBase } from '../../src/questions/contracts';

const cases = [
  { subject: 'sansu', table: mathAssignments, grade: 1 },
  { subject: 'eigo', table: englishAssignments, grade: 3 },
  { subject: 'seikatsu', table: lifeAssignments, grade: 1 },
  { subject: 'kokugo', table: japaneseAssignments, grade: 1 },
  { subject: 'rika', table: scienceAssignments, grade: 3 },
  { subject: 'shakai', table: socialAssignments, grade: 3 },
] as const;

describe('subject skill question and training integration', () => {
  it.each(cases)('$subject の各問題が実戦の技クエリに含まれる', async ({ subject, table }) => {
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
      });
    const { bank } = await QuestionBank.load(files(`content/questions/${subject}`), async (path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    const candidates = new Map<string, Set<string>>();
    for (const [questionId, skillId] of Object.entries(table)) {
      const question = bank.get(questionId);
      expect(question, questionId).toBeDefined();
      if (!question) continue;
      const cacheKey = `${skillId}:${question.grade}`;
      if (!candidates.has(cacheKey)) {
        const skill = content.skills.get(skillId);
        expect(skill, skillId).toBeDefined();
        if (!skill) continue;
        const query = questionQueryForSkill({
          skill,
          grade: question.grade,
          uniqueSkillIds: Object.values(content.settings.subjectGauge.uniqueSkills),
          hasCandidate: (query) => filterCandidates(bank, query).length > 0,
        });
        candidates.set(cacheKey, new Set(filterCandidates(bank, query).map((item) => item.id)));
      }
      expect(candidates.get(cacheKey)?.has(questionId), questionId).toBe(true);
    }
  });
  it.each(cases)('$subject の各技から実際の問題を出題できる', async ({ subject, table }) => {
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
      });
    const { bank } = await QuestionBank.load(files(`content/questions/${subject}`), async (path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    for (const id of new Set(Object.values(table))) {
      const skill = content.skills.get(id)!;
      const grade = skill.gradeRange[0];
      const query = battleQuestionQuery(skill, false, grade, bank);
      expect(filterCandidates(bank, query).length, id).toBeGreaterThan(0);
    }
  });
  it('keeps existing unassigned skill settings from the content source', async () => {
    const content = await loadContent(async (path) => {
      const data = JSON.parse(readFileSync(`content/${path}`, 'utf8'));
      if (path === 'skills.json') {
        const burst = data.find((skill: { id: string }) => skill.id === 'sk-burst-sansu');
        burst.costGauge = 50;
      }
      return data;
    });
    expect(content.skills.get('sk-burst-sansu')?.costGauge).toBe(50);
  });
  it('preserves a changed canonical element when loading an assigned skill', async () => {
    const content = await loadContent(async (path) => {
      const data = JSON.parse(readFileSync(`content/${path}`, 'utf8'));
      if (path === 'skills.json') {
        const skill = data.find((entry: { id: string }) => entry.id === 'sk-tashizan-giri');
        skill.element = 'mori';
      }
      return data;
    });
    expect(content.skills.get('sk-tashizan-giri')?.element).toBe('mori');
  });
  it('loads assigned skills with question filters and applies their saved level', async () => {
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    for (const { subject, table } of cases) {
      const id = Object.values(table)[0]!;
      const skill = content.skills.get(id)!;
      expect(skill.subject).toBe(subject);
      expect(skill.questionTags).toContain(`assigned:${id}`);
      const maxTraining =
        subject === 'sansu' ? { ['math-level:' + id]: 4 } : { [subject + '-training:' + id]: 8 };
      expect(trainedAssignedSkill(skill, maxTraining).power).toBe(skill.power);
      expect(trainedAssignedSkill(skill, {}).power).toBeLessThan(skill.power);
    }
  });
  it.each(cases)(
    '$subject limits questions to the chosen skill and learns it on a perfect answer',
    ({ subject, table, grade }) => {
      const entries = Object.entries(table);
      const game = createNewGame({ name: 'ハル', grade }, 100);
      const [id, skill] = entries.find(
        ([questionId, assigned]) =>
          questionId.includes(`.g${grade}.`) && !game.player.skills.includes(assigned),
      )!;
      const other = entries.find(
        ([questionId, assigned]) => questionId.includes(`.g${grade}.`) && assigned !== skill,
      )!;
      const question = (questionId: string): QuestionBase => ({
        id: questionId,
        type: 'choice',
        subject,
        grade,
        unit: `${subject}.g${grade}.test`,
        payload: {},
      });
      const bank = new QuestionBank();
      bank.add(question(id));
      bank.add(question(other[0]));
      expect(
        filterCandidates(bank, { subject, gradeRange: [grade, grade], tags: [`assigned:${skill}`] }).map(
          (q) => q.id,
        ),
      ).toEqual([id]);
      const result = { questionId: id, score: 0.5, timeMs: 100, attempts: 1 };
      recordLearningResult(game, question(id), result, 1, 2, 'battle');
      expect(game.player.skills).not.toContain(skill);
      for (let i = 0; i < 9; i++)
        recordLearningResult(game, question(id), { ...result, score: 1 }, 1, 2, 'battle');
      if (subject === 'sansu') {
        expect(game.player.skills).not.toContain(skill);
        expect(game.progress.counters['addition-perfect:' + id]).toBe(1);
        expect(game.progress.counters['math-level:' + skill]).toBeUndefined();
        return;
      }
      expect(game.player.skills.filter((value) => value === skill)).toHaveLength(1);
      const prefix = subject;
      expect(game.progress.counters[`${prefix}-training:${skill}`]).toBe(8);
      expect(assignedSkillLevel(game.progress.counters[`${prefix}-training:${skill}`]!)).toBe(4);
    },
  );
});

it('はっぱあらしの追加効果が実際の戦闘用データにも引き継がれる', async () => {
  const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
  expect(content.skills.get('sk-happa-arashi')?.additionalEffect).toMatchObject({
    stat: 'atk',
    target: 'self',
    chance: 30,
    multiplier: 1.2,
    turns: 3,
  });
});
