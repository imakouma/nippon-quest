import mathLevels from '../../../content/math-skill-level-units.json';
import mathUnlock from '../../../content/math-skill-prerequisites.json';
import mathQuestions from '../../../content/math-roadmap-questions.json';
import otherQuestions from '../../../content/subject-roadmap-questions.json';
import otherRules from '../../../content/subject-skill-unit-rules.json';
import { subjectSkillRows } from './subjectSkillRows';
import type { Subject } from '../content/schemas';
import type { GameState } from '../state/schema';
import { assignedSkillLevel, progressionPrefix, savedUnitSkillLevel } from './assignedSkillTraining';
import { unitTraining, type UnitRequirement } from './unitSkillTraining';

import { roadmapSubjects } from './roadmapSkillUnlocks';
export { roadmapSubjects, initialRoadmapSkills, isRoadmapSkill } from './roadmapSkillUnlocks';
interface Rule {
  subject: string;
  unlock: string[];
  levels: string[][];
}
const rules: Record<string, Rule> = { ...otherRules };
for (const [id, unlock] of Object.entries(mathUnlock)) {
  rules[id] = { subject: 'sansu', unlock, levels: mathLevels[id as keyof typeof mathLevels] };
}
const units: Record<string, string[]> = { ...otherQuestions, ...mathQuestions };
const names = new Map<string, string>();
for (const [, rows] of subjectSkillRows) for (const row of rows) names.set(row.id, row.name);
const catalog = new Map(
  roadmapSubjects.map((subject) => [
    subject,
    {
      rules: Object.entries(rules).filter(([, rule]) => rule.subject === subject),
      units: Object.entries(units).filter(([unit]) => unit.startsWith(subject + '.')),
    },
  ]),
);
const byQuestion = new Map<string, string>();
for (const [unit, ids] of Object.entries(units)) for (const id of ids) byQuestion.set(id, unit);
const perfectPrefix = (subject: Subject) =>
  subject === 'sansu' ? 'addition-perfect:' : subject + '-perfect:';
/** 回答済みIDも必要な場合は、同じ履歴走査で 渡された Set に追加する。 */
export function perfectQuestionIds(game: GameState, subject: Subject, answered?: Set<string>): Set<string> {
  const perfect = new Set<string>();
  const prefix = perfectPrefix(subject);
  for (const [key, value] of Object.entries(game.progress.counters))
    if (value && key.startsWith(prefix)) perfect.add(key.slice(prefix.length));
  for (const attempt of game.learning.attempts) {
    const id = attempt.questionId;
    answered?.add(id);
    if (attempt.score === 1 && byQuestion.get(id)?.startsWith(subject + '.')) perfect.add(id);
  }
  return perfect;
}
export function unitProgress(game: GameState, subject: Subject): Map<string, UnitRequirement> {
  const solved = new Map<string, number>();
  for (const q of perfectQuestionIds(game, subject)) {
    const unit = byQuestion.get(q);
    if (unit) solved.set(unit, (solved.get(unit) ?? 0) + 1);
  }
  return new Map(
    catalog
      .get(subject)!
      .units.map(([unit, ids]) => [
        unit,
        { unit, total: ids.length, left: ids.length - (solved.get(unit) ?? 0) },
      ]),
  );
}
export function subjectRoadmapProgress(
  game: GameState,
  subject: Subject,
  progress = unitProgress(game, subject),
) {
  return catalog.get(subject)!.rules.map(([id, rule]) => {
    const needs = rule.unlock.map((u) => progress.get(u)!);
    const learned = game.player.skills.includes(id);
    const eligible = learned || needs.every((n) => n.total > 0 && n.left === 0);
    return {
      id,
      name: names.get(id)!,
      learned,
      needs,
      ...unitTraining(
        rule.levels,
        progress,
        eligible,
        savedUnitSkillLevel(subject, id, game.progress.counters),
        subject === 'sansu' ? 'next-stage' : 'cumulative',
      ),
    };
  });
}
export interface SkillChange {
  id: string;
  level: number;
  learned: boolean;
}
export function syncSubjectRoadmap(game: GameState, subject: Subject): SkillChange[] {
  const counters = game.progress.counters,
    prefix = progressionPrefix(subject);
  if (!counters[prefix + '-unit-levels']) {
    for (const id of game.player.skills) {
      if (rules[id]?.subject !== subject) continue;
      const legacy = assignedSkillLevel(counters[prefix + '-training:' + id] ?? 0);
      if (legacy > 1)
        counters[prefix + '-level:' + id] = Math.max(savedUnitSkillLevel(subject, id, counters), legacy);
    }
    counters[prefix + '-unit-levels'] = 1;
  }
  if (game.learning.attempts.length && !counters[prefix + '-perfect-imported']) {
    for (const a of game.learning.attempts) {
      if (a.score === 1 && byQuestion.get(a.questionId)?.startsWith(subject + '.'))
        counters[perfectPrefix(subject) + a.questionId] = 1;
    }
    counters[prefix + '-perfect-imported'] = 1;
  }
  const changes: SkillChange[] = [];
  for (const skill of subjectRoadmapProgress(game, subject)) {
    const previous = savedUnitSkillLevel(subject, skill.id, counters);
    const { level } = skill;
    if (level > previous) counters[prefix + '-level:' + skill.id] = level;
    const learned = !skill.learned && skill.needs.every((n) => n.total > 0 && n.left === 0);
    if (learned) game.player.skills.push(skill.id);
    if (learned || (skill.learned && level > previous)) changes.push({ id: skill.id, level, learned });
  }
  return changes;
}
export function recordSubjectPerfect(game: GameState, subject: Subject, id: string) {
  if (!byQuestion.get(id)?.startsWith(subject + '.')) return [];
  game.progress.counters[perfectPrefix(subject) + id] = 1;
  return syncSubjectRoadmap(game, subject);
}
