import mathUnlock from '../../../content/math-skill-prerequisites.json' with { type: 'json' };
import otherRules from '../../../content/subject-skill-unit-rules.json' with { type: 'json' };
import type { Subject } from '../content/schemas';

export const roadmapSubjects: readonly Subject[] = ['sansu', 'kokugo', 'rika', 'shakai', 'eigo', 'seikatsu'];
export const progressionPrefix = (subject: Subject) => (subject === 'sansu' ? 'math' : subject);
export const isMathRoadmapSkill = (id: string) => Object.hasOwn(mathUnlock, id);
export const isRoadmapSkill = (id: string) => isMathRoadmapSkill(id) || Object.hasOwn(otherRules, id);
export const initialRoadmapSkills = [
  ...Object.entries(otherRules)
    .filter(([, rule]) => !rule.unlock.length)
    .map(([id]) => id),
  ...Object.entries(mathUnlock)
    .filter(([, units]) => !units.length)
    .map(([id]) => id),
];
