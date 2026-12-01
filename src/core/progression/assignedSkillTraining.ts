import { isRoadmapSkill, progressionPrefix } from './roadmapSkillUnlocks';
export { isMathRoadmapSkill, progressionPrefix } from './roadmapSkillUnlocks';
import type { Grade, Skill, Subject } from '../content/schemas';

export function assignedSkillLevel(correct: number): number {
  if (correct >= 8) return 4;
  if (correct >= 4) return 3;
  if (correct >= 2) return 2;
  return 1;
}

export function savedUnitSkillLevel(
  subject: Subject,
  id: string,
  counters: Readonly<Record<string, number>>,
): number {
  return Math.max(1, Math.min(4, counters[progressionPrefix(subject) + '-level:' + id] ?? 1));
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
const hammerPowerByLevel = [120, 140, 160, 180] as const;

export function trainedAssignedSkill(skill: Skill, counters: Readonly<Record<string, number>>): Skill {
  if (!skill.questionTags?.includes(`assigned:${skill.id}`)) return skill;
  const level = assignedTrainingLevel(skill, counters);
  return {
    ...skill,
    power:
      skill.id === MULTIPLICATION_HAMMER_ID
        ? hammerPowerByLevel[level - 1]!
        : Math.round((skill.power * (28 + level * 3)) / 40),
    accuracy: Math.max(0, (skill.accuracy ?? 100) - (4 - level) * 4),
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
