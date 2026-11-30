/** Keep the landscape skill/unit trees in sync with the game's curriculum and reward rules. */
import { writeFileSync } from 'node:fs';
import unitDefinitions from '../content/units.json';
import mathQuestions from '../content/math-roadmap-questions.json';
import subjectQuestions from '../content/subject-roadmap-questions.json';
import mathUnlocks from '../content/math-skill-prerequisites.json';
import mathLevels from '../content/math-skill-level-units.json';
import otherRules from '../content/subject-skill-unit-rules.json';
import { unitSchema } from '../src/core/content/schemas';
import { canonicalUnitId } from '../src/core/learning/unitAliases';
import {
  assignedSkillForQuestion,
  assignedSkillIds,
  subjectSkillRows,
} from '../src/core/progression/subjectSkillAssignments';
import { createServer } from 'vite';
import type * as Roadmap from '../src/scenes/overworld/roadmap';
import { stripRuby } from '../src/ui/ruby';

const labels = {
  sansu: '算数',
  kokugo: '国語',
  rika: '理科',
  shakai: '社会',
  eigo: '英語',
  seikatsu: '生活',
};
const questions: Record<string, string[]> = { ...mathQuestions, ...subjectQuestions };
const rules: Record<string, { unlock: string[]; levels: string[][] }> = { ...otherRules };
for (const [id, unlock] of Object.entries(mathUnlocks)) {
  rules[id] = { unlock, levels: mathLevels[id as keyof typeof mathLevels] };
}
// Load the same Vite curriculum modules as the game, including its import.meta.glob catalog.
const vite = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
});
const { buildGameRoadmapNodes } = (await vite
  .ssrLoadModule('/src/scenes/overworld/roadmap.ts')
  .finally(() => vite.close())) as typeof Roadmap;
const nodes = buildGameRoadmapNodes({
  units: unitSchema.array().parse(unitDefinitions),
  mastery: {},
  playerGrade: 6,
  challengeHigher: true,
  revealAll: true,
  subjectLabel: (s) => s,
});
const atlas = Object.fromEntries(
  subjectSkillRows.map(([subject, definitions]) => {
    const subjectNodes = nodes.filter((n) => n.subject === subject);
    const ids = subjectNodes.map((n) => canonicalUnitId(n.id));
    const available = new Set(ids);
    const units = Object.fromEntries(
      subjectNodes.map((n) => {
        const id = canonicalUnitId(n.id);
        return [
          id,
          {
            name: stripRuby(n.name),
            before: n.prerequisiteIds.map(canonicalUnitId).filter((u) => available.has(u)),
            count: questions[id]?.length ?? 0,
            grade: n.grade,
          },
        ];
      }),
    );
    const weights = Object.fromEntries(
      ids.map((id) => {
        const counts: Record<string, number> = {};
        for (const q of questions[id] ?? []) {
          const skill = assignedSkillForQuestion(subject, q);
          if (skill) counts[skill] = (counts[skill] ?? 0) + 1;
        }
        return [id, counts];
      }),
    );
    const tracked = assignedSkillIds(subject);
    const skills = definitions
      .filter((s) => tracked.has(s.id))
      .map((s) => {
        const rule = rules[s.id];
        if (
          !rule ||
          rule.levels.length !== 3 ||
          [...rule.unlock, ...rule.levels.flat()].some((id) => !units[id]?.count)
        ) {
          throw new Error('Missing playable unit for ' + s.id);
        }
        return {
          id: s.id,
          name: stripRuby(s.name),
          grade: s.gradeRange[0],
          requires: rule.unlock,
          levels: rule.levels,
        };
      });
    if (tracked.size !== skills.length) throw new Error('Skill missing from ' + subject);
    return [subject, { subject, label: labels[subject], units, weights, skills, ids }];
  }),
);
writeFileSync(
  new URL('../public/learning-atlas/atlas-subject-data.js', import.meta.url),
  'window.atlasSubjects=' + JSON.stringify(atlas) + ';\n',
);
