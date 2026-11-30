import { completeSkillGates } from './skillUnitFixtures';
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assignments from '../../content/rika-skill-assignments.json';
import skills from '../../content/rika-skills.json';
import { createNewGame } from '../../src/core/state/newGame';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';
import { availableLoadoutSkills, setLoadoutSkill } from '../../src/core/progression/heroSkillLoadout';
import { skillSchema } from '../../src/core/content/schemas';
import { battleQuestionQuery } from '../../src/scenes/battle/questionQuery';
import { QuestionBank } from '../../src/questions/engine/bank';
import { filterCandidates } from '../../src/questions/engine/pick';
import type { QuestionBase } from '../../src/questions/contracts';

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
  });
}

describe('理科の全問題の出題経路', () => {
  it('各問題を実際の読み込みと割当技の戦闘クエリで選べる', async () => {
    const paths = files('content/questions/rika');
    const questions = paths.flatMap((path) => JSON.parse(readFileSync(path, 'utf8')) as QuestionBase[]);
    const manifest = JSON.parse(readFileSync('content/manifest.json', 'utf8')) as { questions: string[] };
    expect(manifest.questions.filter((path) => path.startsWith('questions/rika/')).sort()).toEqual(
      paths.map((path) => path.replace(/^content\//, '')).sort(),
    );
    const ids = questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const raw = readFileSync('content/rika-skill-assignments.json', 'utf8');
    const keys = [...raw.matchAll(/^\s*"([^"\\]+)"\s*:/gm)].map((match) => match[1]);
    expect(new Set(keys).size).toBe(keys.length);
    const mapping: Readonly<Record<string, string>> = assignments;
    expect(Object.keys(mapping).sort()).toEqual(ids.sort());
    const byId = new Map(skills.map((row) => [row.id, skillSchema.parse(row)]));
    expect(byId.size).toBe(skills.length);
    const { bank, report } = await QuestionBank.load(paths, async (path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    expect(report.skipped).toEqual([]);
    expect(report.omitted).toBe(0);
    expect(report.quarantined).toBe(0);
    expect(report.loaded).toBe(questions.length);
    for (const question of questions) {
      const skill = byId.get(mapping[question.id] ?? '');
      expect(skill, question.id).toBeDefined();
      expect(skill!.subject, question.id).toBe('rika');
      expect(skill!.gradeRange, question.id).toEqual([question.grade, question.grade]);
      expect(skill!.questionTags, question.id).toContain(`assigned:${skill!.id}`);
      expect(
        filterCandidates(bank, battleQuestionQuery(skill!, false, question.grade, bank)).map((q) => q.id),
        question.id,
      ).toContain(question.id);
    }
  });

  it('各割当技は必要単元を満点でクリアすると通常枠に編成できる', async () => {
    const paths = files('content/questions/rika');
    const { bank } = await QuestionBank.load(paths, async (path) => JSON.parse(readFileSync(path, 'utf8')));
    const byId = new Map(skills.map((row) => [row.id, skillSchema.parse(row)]));
    const mapping: Readonly<Record<string, string>> = assignments;
    for (const skill of byId.values()) {
      const question = bank.all().find((q) => mapping[q.id] === skill.id)!;
      expect(question, skill.id).toBeDefined();
      const game = createNewGame({ name: 'ハル', grade: question.grade }, 100);
      completeSkillGates(game, 'rika', skill.id);
      recordLearningResult(
        game,
        question,
        { questionId: question.id, score: 1, timeMs: 100, attempts: 1 },
        1,
        2,
        'battle',
      );
      expect(game.player.skills, skill.id).toContain(skill.id);
      const available = availableLoadoutSkills(game.player.skills, [], byId, {});
      expect(available, skill.id).toContain(skill.id);
      expect(
        setLoadoutSkill({ normal: [], charge: [] }, 'normal', 0, skill.id, byId, available)?.normal,
        skill.id,
      ).toEqual([skill.id]);
    }
  });
});
