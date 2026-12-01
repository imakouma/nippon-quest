/** Keep the landscape skill/unit trees in sync with the game's curriculum and reward rules. */
import { writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import ja from '../content/i18n/ja.json';
import mathQuestions from '../content/math-roadmap-questions.json';
import subjectQuestions from '../content/subject-roadmap-questions.json';
import mathUnlocks from '../content/math-skill-prerequisites.json';
import mathLevels from '../content/math-skill-level-units.json';
import otherRules from '../content/subject-skill-unit-rules.json';
import moveMpLimits from '../content/skill-mp-limits.json';
import { loadContent } from '../src/core/content/loader';
import type { Skill } from '../src/core/content/schemas';
import { canonicalUnitId } from '../src/core/learning/unitAliases';
import { progressionPrefix, trainedAssignedSkill } from '../src/core/progression/assignedSkillTraining';
import { retiredMathSkillIds } from '../src/core/progression/mathSkillAliases';
import { assignedSkillForQuestion, assignedSkillIds } from '../src/core/progression/subjectSkillAssignments';
import { subjectSkillRows } from '../src/core/progression/subjectSkillRows';
import { ICONS, ICON_SIZE } from '../src/rendering/icons';
import { NQ } from '../src/rendering/palette';
import { createServer } from 'vite';
import type * as Roadmap from '../src/scenes/overworld/roadmap';
import { format } from '../src/ui/i18n';
import { stripRuby } from '../src/ui/ruby';
import { buildAtlasLinks } from './roadmap-atlas-links';
import { reachableSkillStages } from './roadmap-atlas-levels';

const content = await loadContent(async (path) =>
  JSON.parse(await readFile(new URL('../content/' + path, import.meta.url), 'utf8')),
);
const mpLimits: Readonly<Record<string, number>> = moveMpLimits;

function battleProfile(skill: Skill, maxLevel: number) {
  if (skill.effect !== 'damage' || content.settings.subjectGauge.uniqueSkills[skill.subject] === skill.id) {
    throw new Error('Roadmap battle profile requires a regular attack skill: ' + skill.id);
  }
  const extra = skill.additionalEffect;
  const extraEffect = extra
    ? stripRuby(
        format(
          extra.target === 'self' ? ja.battle.roadmapAttackSelfEffect : ja.battle.roadmapAttackTargetEffect,
          {
            stat: extra.stat === 'atk' ? ja.field.statAtk : ja.field.statDef,
            turns: extra.turns,
            chance: extra.chance,
            n: extra.multiplier,
          },
        ),
      )
    : undefined;
  const profiles = Array.from({ length: maxLevel }, (_, index) =>
    trainedAssignedSkill(skill, { [progressionPrefix(skill.subject) + '-level:' + skill.id]: index + 1 }),
  );
  const maxMp = mpLimits[skill.id];
  if (maxMp === undefined) throw new Error('Missing skill MP limit for ' + skill.id);
  return {
    element: skill.element,
    extraEffect,
    costGauge: skill.costGauge,
    maxMp,
    power: profiles.map((p) => p.power),
    accuracy: profiles.map((p) => p.accuracy ?? 100),
  };
}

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
  units: content.units.values(),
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
        if (!rule) throw new Error('Missing skill progression rule for ' + s.id);
        const levels = reachableSkillStages(s.id, rule.levels);
        if ([...rule.unlock, ...levels.flat()].some((id) => !units[id]?.count))
          throw new Error('Missing playable unit for ' + s.id);
        return {
          id: s.id,
          name: stripRuby(s.name),
          grade: s.gradeRange[0],
          ...(s.gradeRange[1]! > s.gradeRange[0]! && { gradeEnd: s.gradeRange[1] }),
          requires: rule.unlock,
          levels,
          battle: battleProfile(content.skills.get(s.id)!, levels.length + 1),
        };
      });
    if (tracked.size !== skills.length) throw new Error('Skill missing from ' + subject);
    const links = buildAtlasLinks(skills, units, weights);
    return [subject, { subject, label: labels[subject], units, skills, links, ids }];
  }),
);
// The standalone map uses the same 8×8 pixel art as the battle HUD.
const elementDetails = Object.fromEntries(
  content.elements.elements.map((id) => {
    const icon = ICONS['el-' + id];
    if (!icon) throw new Error('Missing battle element icon: ' + id);
    const colors: Record<string, string> = { o: NQ.ink, ...icon.colors };
    const pixels = icon.rows.flatMap((row, y) =>
      [...row].map((pixel, x) =>
        pixel === '.' ? '' : `<path fill="${colors[pixel]}" d="M${x} ${y}h1v1h-1z"/>`,
      ),
    );
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}" shape-rendering="crispEdges">${pixels.join('')}</svg>`;
    return [
      id,
      {
        name: ja.elements[id],
        icon: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
      },
    ];
  }),
);
const abilityLabels = Object.fromEntries(
  Object.entries({
    ...ja.roadmapAbility,
    normalSkill: ja.battle.normalSkills,
    chargeSkill: ja.battle.chargeSkills,
    mp: ja.field.statMp,
  }).map(([key, value]) => [key, stripRuby(value)]),
);
writeFileSync(
  new URL('../public/learning-atlas/atlas-subject-data.js', import.meta.url),
  'window.atlasSubjects=' +
    JSON.stringify(atlas) +
    ';\nwindow.atlasAbilityLabels=' +
    JSON.stringify(abilityLabels) +
    ';\nwindow.atlasElements=' +
    JSON.stringify(elementDetails) +
    ';\nwindow.atlasSkillAliases=' +
    JSON.stringify(retiredMathSkillIds) +
    ';\n',
);
