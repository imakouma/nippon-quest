import { completeSkillGates } from './skillUnitFixtures';
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assignments from '../../content/kokugo-skill-assignments.json';
import { loadContent } from '../../src/core/content/loader';
import { curriculumGraph } from '../../src/core/learning/catalog';
import { rankLearningRecommendations } from '../../src/core/learning/recommendationPolicy';
import {
  availableLoadoutSkills,
  defaultSkillLoadout,
  setLoadoutSkill,
} from '../../src/core/progression/heroSkillLoadout';
import { createNewGame } from '../../src/core/state/newGame';
import { exportGameJson, importGameJson } from '../../src/core/state/serialization';
import { recordLearningResult } from '../../src/scenes/shared/askEnv';
import { questionQueryForSkill } from '../../src/scenes/battle/questionQueries';
import { QuestionBank } from '../../src/questions/engine/bank';
import { filterCandidates } from '../../src/questions/engine/pick';
import type { QuestionBase } from '../../src/questions/contracts';

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : path.endsWith('.json') ? [path] : [];
  });
}

describe('国語の問題から技への到達可能性', () => {
  it('読み込み可能な各問題が、習得・編成できる割当技の実際の出題候補に含まれる', async () => {
    const paths = files('content/questions/kokugo');
    const all = paths.flatMap((path) => JSON.parse(readFileSync(path, 'utf8')) as QuestionBase[]);
    const raw = readFileSync('content/kokugo-skill-assignments.json', 'utf8');
    const keys = [...raw.matchAll(/^\s*"([^"]+)"\s*:/gm)].map((m) => m[1]);
    expect(new Set(keys).size).toBe(keys.length);
    const table: Readonly<Record<string, string>> = assignments;
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(Object.keys(table).sort()).toEqual(all.map((q) => q.id).sort());
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    const { bank, report } = await QuestionBank.load(paths, async (path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    expect(report.skipped).toEqual([]);
    expect(report.omitted).toBe(0);
    expect(report.quarantined).toBe(0);
    expect(bank.size).toBe(all.length);
    const candidates = new Map<string, Set<string>>();
    for (const question of all) {
      const id = table[question.id]!;
      const skill = content.skills.get(id);
      expect(skill, question.id).toBeDefined();
      expect(skill!.subject, question.id).toBe('kokugo');
      expect(question.grade, question.id).toBeGreaterThanOrEqual(skill!.gradeRange[0]);
      expect(question.grade, question.id).toBeLessThanOrEqual(skill!.gradeRange[1]);
      const key = `${id}:${question.grade}`;
      if (!candidates.has(key)) {
        const game = createNewGame({ name: 'ハル', grade: question.grade }, 100);
        completeSkillGates(game, 'kokugo', id);
        recordLearningResult(
          game,
          question,
          { questionId: question.id, score: 1, timeMs: 1, attempts: 1 },
          1,
          2,
          'battle',
        );
        expect(game.player.skills, key).toContain(id);
        expect(
          availableLoadoutSkills(
            game.player.skills,
            [],
            content.skills,
            content.settings.subjectGauge.uniqueSkills,
          ),
          key,
        ).toContain(id);
        const query = questionQueryForSkill({
          skill: skill!,
          grade: question.grade,
          uniqueSkillIds: Object.values(content.settings.subjectGauge.uniqueSkills),
          hasCandidate: (query) => filterCandidates(bank, query).length > 0,
        });
        const loadout = defaultSkillLoadout([id], content.skills, content.settings.subjectGauge.uniqueSkills);
        const available = availableLoadoutSkills(
          game.player.skills,
          [],
          content.skills,
          content.settings.subjectGauge.uniqueSkills,
        );
        expect(setLoadoutSkill(loadout, 'normal', 0, id, content.skills, available), key).not.toBeNull();
        candidates.set(key, new Set(filterCandidates(bank, query).map((q) => q.id)));
      }
      expect(candidates.get(key)!.has(question.id), question.id).toBe(true);
    }
  }, 30_000);
  it('初期の国語技でゲージをため、未習得技の問題にバーストから到達できる', async () => {
    const content = await loadContent(async (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')));
    const paths = files('content/questions/kokugo');
    const { bank } = await QuestionBank.load(paths, async (path) => JSON.parse(readFileSync(path, 'utf8')));
    const burstId = content.settings.subjectGauge.uniqueSkills.kokugo!;
    const burst = content.skills.get(burstId)!;
    expect(content.settings.subjectGauge.charge.perfect).toBeGreaterThan(0);
    expect(burst.costGauge).toBeLessThanOrEqual(content.settings.subjectGauge.max);
    for (const grade of [1, 2, 3, 4, 5, 6] as const) {
      const game = createNewGame({ name: 'ハル', grade }, 100);
      const loadout = defaultSkillLoadout(
        game.player.skills,
        content.skills,
        content.settings.subjectGauge.uniqueSkills,
      );
      expect(loadout.charge).toContain(burstId);
      const normal = loadout.normal.map((id) => content.skills.get(id)!);
      expect(
        normal.some(
          (skill) =>
            skill.subject === 'kokugo' &&
            skill.costGauge === 0 &&
            filterCandidates(
              bank,
              questionQueryForSkill({
                skill,
                grade,
                uniqueSkillIds: Object.values(content.settings.subjectGauge.uniqueSkills),
                hasCandidate: (query) => filterCandidates(bank, query).length > 0,
              }),
            ).length > 0,
        ),
      ).toBe(true);
      const query = questionQueryForSkill({
        skill: burst,
        grade,
        uniqueSkillIds: Object.values(content.settings.subjectGauge.uniqueSkills),
        hasCandidate: (query) => filterCandidates(bank, query).length > 0,
      });
      const burstCandidates = new Set(filterCandidates(bank, query).map((q) => q.id));
      for (const question of bank.subject('kokugo').filter((q) => q.grade === grade)) {
        expect(burstCandidates.has(question.id), question.id).toBe(true);
      }
    }
  }, 30_000);
  it('未習得技の最初の問題へ、学習ロードマップから到達できる技を確認する', async () => {
    const paths = files('content/questions/kokugo');
    const { bank } = await QuestionBank.load(paths, async (path) => JSON.parse(readFileSync(path, 'utf8')));
    const table: Readonly<Record<string, string>> = assignments;
    for (const grade of [1, 2, 3, 4, 5, 6] as const) {
      const game = createNewGame({ name: 'ハル', grade }, 100);
      const candidates = rankLearningRecommendations({
        graph: curriculumGraph,
        questionBank: bank,
        conceptStates: game.learning.conceptStates,
        attempts: game.learning.attempts,
        recentQuestionIds: game.learning.recent,
        unitMastery: game.learning.mastery,
        grandfatheredUnitIds: [],
        gradeScope: { grade, includeLower: false, challengeHigher: false },
        evaluationNow: Date.now(),
      });
      const skills = new Set(candidates.map((item) => table[item.questionId]));
      const missing = [
        ...new Set(
          bank
            .all()
            .filter((q) => q.grade === grade && !game.player.skills.includes(table[q.id]!))
            .map((q) => table[q.id]!),
        ),
      ].filter((id) => !skills.has(id));
      expect(missing, `grade ${grade}`).toEqual([]);
    }
  }, 30_000);
  it('既存の習得技と訓練回数はセーブの読み書きで保持される', () => {
    const game = createNewGame({ name: 'ハル', grade: 3 }, 100);
    game.player.skills.push('sk-kokugo-3-express', 'sk-kokugo-3-words');
    game.progress.counters['kokugo-training:sk-kokugo-3-express'] = 4;
    const restored = importGameJson(exportGameJson(game));
    expect(restored.player.skills).toContain('sk-kokugo-3-express');
    expect(restored.player.skills).toContain('sk-kokugo-3-words');
    expect(restored.progress.counters['kokugo-training:sk-kokugo-3-express']).toBe(4);
  });
});
