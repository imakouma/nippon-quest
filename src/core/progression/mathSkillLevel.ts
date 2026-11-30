import stageUnits from '../../../content/math-skill-level-units.json';

const unitsForLevels: Record<string, string[][]> = stageUnits;

export interface MathUnitRequirement {
  unit: string;
  total: number;
  left: number;
}

// Both battle entry points use the saved unit-based level and identical scaling.
export { trainedAssignedSkill as trainedMathSkill } from './assignedSkillTraining';

export function mathUnitTraining(
  id: string,
  units: ReadonlyMap<string, MathUnitRequirement>,
  eligible: boolean,
  savedLevel: number,
) {
  const levelStages: { level: number; needs: MathUnitRequirement[] }[] = [];
  const cumulative = new Set<string>();
  let level = eligible ? savedLevel : 1;
  let nextLevel: number | null = null;
  let levelNeeds: MathUnitRequirement[] = [];

  for (const [index, ids] of unitsForLevels[id]!.entries()) {
    const stage = index + 2;
    const needs = ids.map((unit) => units.get(unit)!);
    levelStages.push({ level: stage, needs });
    ids.forEach((unit) => cumulative.add(unit));
    if (stage <= level || nextLevel !== null) continue;
    const required = [...cumulative].map((unit) => units.get(unit)!);
    if (eligible && required.every((n) => n.total > 0 && n.left === 0)) level = stage;
    else {
      nextLevel = stage;
      levelNeeds = required;
    }
  }
  return { level, nextLevel, levelNeeds, levelStages };
}
