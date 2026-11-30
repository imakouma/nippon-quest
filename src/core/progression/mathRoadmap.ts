import prerequisites from '../../../content/math-skill-prerequisites.json';
import questionUnits from '../../../content/math-roadmap-questions.json';
import definitions from '../../../content/math-skills.json';
import type { GameState } from '../state/schema';
import { assignedSkillForQuestion } from './subjectSkillAssignments';
import { assignedSkillLevel } from './assignedSkillTraining';

const prefix = 'addition-perfect:'; // Also reads the original two-skill saves.
const units: Record<string, string[]> = questionUnits;
const byQuestion = new Map<string, string>();
const growth = new Map<string, Map<string, number>>();
for (const [unit, ids] of Object.entries(units)) {
  for (const id of ids) {
    byQuestion.set(id, unit);
    const skill = assignedSkillForQuestion('sansu', id);
    if (!skill) continue;
    const counts = growth.get(skill) ?? new Map<string, number>();
    counts.set(unit, (counts.get(unit) ?? 0) + 1);
    growth.set(skill, counts);
  }
}
const names = new Map(definitions.map((s) => [s.id, s.name]));
const rules = Object.entries(prerequisites);
export const initialMathSkills = rules.filter(([, required]) => !required.length).map(([id]) => id);
export const isMathRoadmapSkill = (id: string) => Object.hasOwn(prerequisites, id);
export function mathRoadmapProgress(game: GameState) {
  const perfect = new Set<string>();
  for (const [key, value] of Object.entries(game.progress.counters)) {
    if (value && key.startsWith(prefix)) perfect.add(key.slice(prefix.length));
  }
  for (const attempt of game.learning.attempts) {
    if (attempt.score === 1 && byQuestion.has(attempt.questionId)) perfect.add(attempt.questionId);
  }
  const solved = new Map<string, number>(),
    trained = new Map<string, number>();
  for (const id of perfect) {
    const unit = byQuestion.get(id);
    if (!unit) continue;
    solved.set(unit, (solved.get(unit) ?? 0) + 1);
    const skill = assignedSkillForQuestion('sansu', id);
    if (skill) trained.set(skill, (trained.get(skill) ?? 0) + 1);
  }
  return rules.map(([id, required]) => ({
    id,
    name: names.get(id)!,
    growth: growth.get(id)!,
    correct: Math.max(trained.get(id) ?? 0, game.progress.counters['math-training:' + id] ?? 0),
    learned: game.player.skills.includes(id),
    needs: required.map((unit) => ({ unit, left: units[unit]!.length - (solved.get(unit) ?? 0) })),
  }));
}

export interface MathSkillChange {
  id: string;
  level: number;
  learned: boolean;
}
export function syncMathRoadmap(game: GameState): MathSkillChange[] {
  const counters = game.progress.counters;
  if (game.learning.attempts.length && !counters['math-perfect-imported']) {
    for (const a of game.learning.attempts)
      if (a.score === 1 && byQuestion.has(a.questionId)) counters[prefix + a.questionId] = 1;
    counters['math-perfect-imported'] = 1;
  }
  const changes: MathSkillChange[] = [];
  for (const skill of mathRoadmapProgress(game)) {
    const key = 'math-training:' + skill.id;
    const previous = assignedSkillLevel(counters[key] ?? 0);
    if (skill.correct) counters[key] = Math.min(8, skill.correct);
    const level = assignedSkillLevel(skill.correct);
    const learned = !skill.learned && skill.needs.every((n) => n.left === 0);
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
