import mathLevels from '../../../content/math-skill-level-units.json' with { type: 'json' };
import subjectRules from '../../../content/subject-skill-unit-rules.json' with { type: 'json' };
import { unitSkillLevelCap } from './unitSkillTraining';
import { isRoadmapSkill, progressionPrefix } from './roadmapSkillUnlocks';
export { isMathRoadmapSkill, progressionPrefix } from './roadmapSkillUnlocks';
import type { Grade, Skill, Subject } from '../content/schemas';

export function assignedSkillLevel(correct: number): number {
  if (correct >= 8) return 4;
  if (correct >= 4) return 3;
  if (correct >= 2) return 2;
  return 1;
}

const levelCaps = new Map([
  ...Object.entries(mathLevels).map(([id, levels]) => [id, unitSkillLevelCap(levels)] as const),
  ...Object.entries(subjectRules).map(([id, rule]) => [id, unitSkillLevelCap(rule.levels)] as const),
]);

// These lines each combine two former skills. Preserve the lower skill's entry power.
const mergedStartingPower = new Map<string, number>([
  ['sk-math-2-06', 78],
  ['sk-math-3-04', 97],
  ['sk-math-3-12', 78],
]);

export function savedUnitSkillLevel(
  subject: Subject,
  id: string,
  counters: Readonly<Record<string, number>>,
): number {
  return Math.max(
    1,
    Math.min(levelCaps.get(id) ?? 1, counters[progressionPrefix(subject) + '-level:' + id] ?? 1),
  );
}

export function assignedTrainingLevel(
  skill: Pick<Skill, 'id' | 'subject'>,
  counters: Readonly<Record<string, number>>,
): number {
  if (isRoadmapSkill(skill.id)) return savedUnitSkillLevel(skill.subject, skill.id, counters);
  const key = `${skill.subject === 'sansu' ? 'math' : skill.subject}-training:${skill.id}`;
  return assignedSkillLevel(counters[key] ?? 0);
}

export const MULTIPLICATION_HAMMER_ID = 'sk-math-3-03';

export function trainedAssignedSkill(skill: Skill, counters: Readonly<Record<string, number>>): Skill {
  if (!skill.questionTags?.includes(`assigned:${skill.id}`)) return skill;
  const level = assignedTrainingLevel(skill, counters);
  const isHammer = skill.id === MULTIPLICATION_HAMMER_ID;
  const highest = levelCaps.get(skill.id) ?? 4; // Non-roadmap training still uses the four legacy tiers.
  const progress = highest === 1 ? 1 : (level - 1) / (highest - 1);
  const startingPower = mergedStartingPower.get(skill.id);
  const accuracyPenalty =
    isHammer || startingPower !== undefined
      ? Math.max(0, 12 - 4 * (level - 1))
      : Math.round(12 * (1 - progress));
  let power = Math.round((skill.power * (31 + 9 * progress)) / 40);
  if (isHammer) power = 120 + 20 * (level - 1);
  else if (startingPower !== undefined)
    power = Math.round(startingPower + (skill.power - startingPower) * progress);
  return {
    ...skill,
    power,
    accuracy: Math.max(0, Math.min(100, (skill.accuracy ?? 100) - accuracyPenalty)),
  };
}

const burstPowerByGrade = [80, 135, 205, 285, 380, 490] as const;

export function subjectBurstForGrade(
  skill: Skill,
  grade: Grade,
  uniqueSkills: Partial<Record<Subject, string>>,
): Skill {
  return uniqueSkills[skill.subject] === skill.id
    ? { ...skill, power: burstPowerByGrade[grade - 1]! }
    : skill;
}
