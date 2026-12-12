import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import assignments from '../../content/math-skill-assignments.json';
import levels from '../../content/math-skill-level-units.json';
import unlocks from '../../content/math-skill-prerequisites.json';
import mathSkills from '../../content/math-skills.json';
import sharedSkills from '../../content/skills.json';
import { canonicalUnitId } from '../../src/core/learning/unitAliases';
import { buildGameRoadmapNodes } from '../../src/scenes/overworld/roadmap';
import { stripRuby } from '../../src/ui/ruby';
import { content } from './helpers';

function digest(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

it('同名の技を統合しても、旧77技の習得・強化単元と1,949問の担当がすべて残る', () => {
  // Baseline 655f6c1d: merge the three same-name ID pairs, keeping every old unit and question.
  // Sorting units ignores their old level groupings; starter status is recorded separately.
  const ids = Object.keys(unlocks).sort((a, b) => a.localeCompare(b, 'en')) as (keyof typeof unlocks)[];
  expect(ids).toHaveLength(74);
  expect(new Set(ids)).toEqual(new Set(Object.keys(levels)));
  expect(new Set(ids)).toEqual(new Set(Object.values(assignments)));
  const governed = mathSkills.filter((skill) => Object.hasOwn(unlocks, skill.id));
  expect(governed).toHaveLength(ids.length);
  expect(new Set(governed.map((skill) => stripRuby(skill.name))).size).toBe(ids.length);
  const unitCatalog = ids.map((id) => [
    id,
    !unlocks[id].length,
    [...unlocks[id], ...levels[id].flat()].sort(),
  ]);
  expect(digest(unitCatalog)).toBe('d6cd03cf06f8445ab9b76acc318bb2cecac0de180d568ad53054965f78eb5bb4');
  const questions = Object.entries(assignments).sort(([a], [b]) => a.localeCompare(b, 'en'));
  expect(questions).toHaveLength(1949);
  expect(digest(questions)).toBe('45b13b06f580eb8c815c801f7b0f03046fb97d97828c9379b0817d130e3538b7');
});

it('初期技4つを維持し、全技で1段階に1単元ずつ、学年と本編の前提単元の順に進む', async () => {
  const game = await content();
  const nodes = buildGameRoadmapNodes({
    units: game.units.values(),
    mastery: {},
    playerGrade: 6,
    challengeHigher: true,
    revealAll: true,
    subjectLabel: (s) => s,
  }).filter((node) => node.subject === 'sansu');
  const units = new Map(nodes.map((node) => [canonicalUnitId(node.id), node]));

  function prerequisites(id: string): Set<string> {
    const found = new Set<string>();
    const pending = [id];
    while (pending.length) {
      for (const raw of units.get(pending.pop()!)!.prerequisiteIds) {
        const unit = canonicalUnitId(raw);
        if (found.has(unit) || !units.has(unit)) continue;
        found.add(unit);
        pending.push(unit);
      }
    }
    return found;
  }

  const starters = Object.entries(unlocks)
    .filter(([, required]) => !required.length)
    .map(([id]) => id);
  expect(starters.sort()).toEqual(['sk-kazoe-giri', 'sk-math-1-05', 'sk-math-1-06', 'sk-math-1-09']);
  for (const [id, required] of Object.entries(unlocks)) {
    const thresholds = levels[id as keyof typeof levels];
    expect(required.length, id).toBeLessThanOrEqual(1);
    for (const threshold of thresholds) expect(threshold, id).toHaveLength(1);
    const steps = [...required, ...thresholds.flat()];
    expect(new Set(steps).size, id).toBe(steps.length);
    const grades = steps.map((unit) => units.get(unit)!.grade);
    expect(grades, id).toEqual([...grades].sort((a, b) => a - b));
    for (const [index, unit] of steps.entries()) {
      const before = prerequisites(unit);
      expect(
        steps.slice(index + 1).filter((later) => before.has(later)),
        id + ' / ' + unit,
      ).toEqual([]);
    }
  }
});

it('統合した3技は本編の共通定義でも同じ名前・学年・威力・ゲージを使用する', () => {
  const merged = [
    { id: 'sk-math-2-06', name: 'ぶんすうカット', gradeRange: [2, 3], power: 150, costGauge: 0, gauge: 1 },
    { id: 'sk-math-3-04', name: 'そろばんはじき', gradeRange: [3, 4], power: 215, costGauge: 50, gauge: 2 },
    { id: 'sk-math-3-12', name: 'ひょうとグラフ', gradeRange: [3, 4], power: 150, costGauge: 0, gauge: 1 },
  ];
  for (const skill of merged) {
    const definition = mathSkills.find((s) => s.id === skill.id);
    expect(definition).toMatchObject(skill);
    expect(sharedSkills.find((s) => s.id === skill.id)).toEqual(definition);
  }
});
