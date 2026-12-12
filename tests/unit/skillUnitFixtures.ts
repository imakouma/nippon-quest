import mathUnlock from '../../content/math-skill-prerequisites.json';
import mathLevels from '../../content/math-skill-level-units.json';
import mathQuestions from '../../content/math-roadmap-questions.json';
import subjectRules from '../../content/subject-skill-unit-rules.json';
import subjectQuestions from '../../content/subject-roadmap-questions.json';
import type { Subject } from '../../src/core/content/schemas';
import type { GameState } from '../../src/core/state/schema';
import { recordSubjectPerfect } from '../../src/core/progression/subjectRoadmap';

export const unitQuestions: Record<string, string[]> = { ...mathQuestions, ...subjectQuestions };
export const testRules: Record<string, { subject: string; unlock: string[]; levels: string[][] }> = {
  ...subjectRules,
};
for (const [id, unlock] of Object.entries(mathUnlock)) {
  testRules[id] = { subject: 'sansu', unlock, levels: mathLevels[id as keyof typeof mathLevels] };
}
export function markPerfect(game: GameState, subject: Subject, questions: string[]) {
  const prefix = subject === 'sansu' ? 'addition-perfect:' : subject + '-perfect:';
  for (const id of questions) game.progress.counters[prefix + id] = 1;
}
export function completeSkillGates(game: GameState, subject: Subject, id: string, level = 1) {
  const rule = testRules[id]!;
  const units = new Set([...rule.unlock, ...rule.levels.slice(0, level - 1).flat()]);
  const ids = [...units].flatMap((u) => unitQuestions[u]!);
  const last = ids.pop();
  markPerfect(game, subject, ids);
  if (last) recordSubjectPerfect(game, subject, last);
}
