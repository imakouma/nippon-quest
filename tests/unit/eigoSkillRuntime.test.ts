import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import assignments from '../../content/eigo-skill-assignments.json';
import { loadContent } from '../../src/core/content/loader';
import { assignedSkillLevel, trainedAssignedSkill } from '../../src/core/progression/assignedSkillTraining';
import { availableLoadoutSkills, setLoadoutSkill } from '../../src/core/progression/heroSkillLoadout';
import { createNewGame } from '../../src/core/state/newGame';
import { QuestionBank } from '../../src/questions/engine/bank';
import { filterCandidates } from '../../src/questions/engine/pick';
import { battleQuestionQuery } from '../../src/scenes/battle/questionQuery';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';

const read = async (path: string) => JSON.parse(readFileSync(`content/${path}`, 'utf8'));
const table: Readonly<Record<string, string>> = assignments;

describe('英語の技から実問題への経路', () => {
  it('マニフェストから全問題を読み、各問題を対応する技で出題・習得・編成できる', async () => {
    const manifest = (await read('manifest.json')) as { questions: string[] };
    const paths = manifest.questions.filter((path) => path.startsWith('questions/eigo/'));
    const { bank, report } = await QuestionBank.load(paths, read);
    expect(report.skipped).toEqual([]);
    expect(report.omitted).toBe(0);
    expect(report.quarantined).toBe(0);
    expect(bank.size).toBe(Object.keys(table).length);
    const content = await loadContent(read);
    for (const [questionId, skillId] of Object.entries(table)) {
      const question = bank.get(questionId);
      expect(question, questionId).toBeDefined();
      const skill = content.skills.get(skillId);
      expect(skill, questionId).toBeDefined();
      const query = battleQuestionQuery(skill!, false, question!.grade, bank);
      expect(
        filterCandidates(bank, query).map((candidate) => candidate.id),
        questionId,
      ).toContain(questionId);
      const game = createNewGame({ name: 'ハル', grade: question!.grade }, 100);
      const result = { questionId, score: 1, timeMs: 100, attempts: 1 };
      recordLearningResult(game, question!, result, 1, 2, 'battle');
      expect(game.player.skills, questionId).toContain(skillId);
      const available = availableLoadoutSkills(game.player.skills, [], content.skills, {});
      const category = skill!.costGauge === 0 ? 'normal' : 'charge';
      expect(
        setLoadoutSkill({ normal: [], charge: [] }, category, 0, skillId, content.skills, available),
        questionId,
      ).not.toBeNull();
    }
  });

  it('満点のみで習得し、英語の保存カウンターに応じて成長する', async () => {
    const content = await loadContent(read);
    const questionId = 'eigo.g3.greetings-preferences.0001';
    const question = (await read('questions/eigo/g3/greetings-preferences/set-001.json'))[0];
    const skillId = table[questionId]!;
    const skill = content.skills.get(skillId)!;
    const game = createNewGame({ name: 'ハル', grade: 3 }, 100);
    const result = { questionId, score: 0.5, timeMs: 100, attempts: 1 };
    recordLearningResult(game, question, result, 1, 2, 'battle');
    expect(game.player.skills).not.toContain(skillId);
    for (let count = 1; count <= 8; count++) {
      recordLearningResult(game, question, { ...result, score: 1 }, 1, 2, 'battle');
      expect(game.progress.counters[`eigo-training:${skillId}`]).toBe(count);
      expect(assignedSkillLevel(count)).toBe(count < 2 ? 1 : count < 4 ? 2 : count < 8 ? 3 : 4);
    }
    expect(trainedAssignedSkill(skill, game.progress.counters).power).toBe(skill.power);
    expect(game.player.skills.filter((id) => id === skillId)).toHaveLength(1);
  });
});
