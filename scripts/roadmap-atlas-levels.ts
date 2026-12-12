import { unitSkillLevelCap } from '../src/core/progression/unitSkillTraining';

export function reachableSkillStages(skillId: string, stages: string[][]): string[][] {
  const count = unitSkillLevelCap(stages) - 1;
  if (stages.slice(count).some((stage) => stage.length > 0)) {
    throw new Error('Nonempty skill level after an empty stage for ' + skillId);
  }
  return stages.slice(0, count);
}
