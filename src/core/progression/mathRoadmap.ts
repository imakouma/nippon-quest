import prerequisites from '../../../content/math-skill-prerequisites.json';
import questionUnits from '../../../content/math-roadmap-questions.json';
import definitions from '../../../content/math-skills.json';
import type { GameState } from '../state/schema';
import { mathUnitTraining } from './mathSkillLevel';
import { assignedSkillLevel, isMathRoadmapSkill, savedMathSkillLevel } from './assignedSkillTraining';

const prefix = 'addition-perfect:'; // Also reads the original two-skill saves.
const units: Record<string, string[]> = questionUnits;
const byQuestion = new Map<string, string>();
for (const [unit, ids] of Object.entries(units)) {
  for (const id of ids) byQuestion.set(id, unit);
}
const names = new Map(definitions.map((s) => [s.id, s.name]));
const rules = Object.entries(prerequisites);
export const initialMathSkills = rules.filter(([, required]) => !required.length).map(([id]) => id);
export { isMathRoadmapSkill };
export function mathUnitProgress(game: GameState) {
  const perfect = new Set<string>();
  for (const [key, value] of Object.entries(game.progress.counters)) {
    if (value && key.startsWith(prefix)) perfect.add(key.slice(prefix.length));
  }
  for (const attempt of game.learning.attempts) {
    if (attempt.score === 1 && byQuestion.has(attempt.questionId)) perfect.add(attempt.questionId);
  }
  const solved = new Map<string, number>();
  for (const id of perfect) {
    const unit = byQuestion.get(id);
    if (!unit) continue;
    solved.set(unit, (solved.get(unit) ?? 0) + 1);
  }
  return new Map(
    Object.entries(units).map(
      ([unit, ids]) =>
        [unit, { unit, total: ids.length, left: ids.length - (solved.get(unit) ?? 0) }] as const,
    ),
  );
}

export function mathRoadmapProgress(game: GameState, unitProgress = mathUnitProgress(game)) {
  return rules.map(([id, required]) => {
    const needs = required.map((unit) => unitProgress.get(unit)!);
    const learned = game.player.skills.includes(id);
    const eligible = learned || needs.every((n) => n.total > 0 && n.left === 0);
    return {
      id,
      name: names.get(id)!,
      learned,
      needs,
      ...mathUnitTraining(id, unitProgress, eligible, savedMathSkillLevel(id, game.progress.counters)),
    };
  });
}

export interface MathSkillChange {
  id: string;
  level: number;
  learned: boolean;
}
export function syncMathRoadmap(game: GameState): MathSkillChange[] {
  const counters = game.progress.counters;
  if (!counters['math-unit-levels']) {
    for (const id of game.player.skills.filter(isMathRoadmapSkill)) {
      const oldLevel = assignedSkillLevel(counters['math-training:' + id] ?? 0);
      if (oldLevel > 1) counters['math-level:' + id] = Math.max(savedMathSkillLevel(id, counters), oldLevel);
    }
    counters['math-unit-levels'] = 1;
  }
  if (game.learning.attempts.length && !counters['math-perfect-imported']) {
    for (const a of game.learning.attempts)
      if (a.score === 1 && byQuestion.has(a.questionId)) counters[prefix + a.questionId] = 1;
    counters['math-perfect-imported'] = 1;
  }
  const changes: MathSkillChange[] = [];
  for (const skill of mathRoadmapProgress(game)) {
    const previous = savedMathSkillLevel(skill.id, counters);
    const level = skill.level;
    if (level > previous) counters['math-level:' + skill.id] = level;
    const learned = !skill.learned && skill.needs.every((n) => n.total > 0 && n.left === 0);
    if (learned) game.player.skills.push(skill.id);
    if (learned || (skill.learned && level > previous)) changes.push({ id: skill.id, level, learned });
  }
  return changes;
}
export function recordMathPerfect(game: GameState, id: string) {
  if (!byQuestion.has(id)) return [];
  game.progress.counters[prefix + id] = 1;
  return syncMathRoadmap(game);
}
