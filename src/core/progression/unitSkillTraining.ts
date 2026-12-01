export interface UnitRequirement {
  unit: string;
  total: number;
  left: number;
}

/** A skill is learned at level one. An empty stage ends its authored progression. */
export function unitSkillLevelCap(stages: readonly (readonly string[])[]): number {
  const firstEmpty = stages.findIndex((ids) => ids.length === 0);
  return 1 + (firstEmpty < 0 ? stages.length : firstEmpty);
}

export function unitTraining(
  stages: readonly string[][],
  units: ReadonlyMap<string, UnitRequirement>,
  eligible: boolean,
  savedLevel: number,
  requirements: 'cumulative' | 'next-stage' = 'cumulative',
) {
  const levelStages: { level: number; needs: UnitRequirement[] }[] = [];
  const cumulative = new Set<string>();
  let level = eligible ? Math.min(savedLevel, unitSkillLevelCap(stages)) : 1;
  let nextLevel: number | null = null;
  let levelNeeds: UnitRequirement[] = [];

  for (const [index, ids] of stages.entries()) {
    if (!ids.length) break;
    const stage = index + 2;
    const needs = ids.map((unit) => units.get(unit)!);
    levelStages.push({ level: stage, needs });
    ids.forEach((unit) => cumulative.add(unit));
    if (stage <= level || nextLevel !== null) continue;
    const required = requirements === 'next-stage' ? needs : [...cumulative].map((unit) => units.get(unit)!);
    if (eligible && required.every((n) => n.total > 0 && n.left === 0)) level = stage;
    else {
      nextLevel = stage;
      levelNeeds = required;
    }
  }
  return { level, nextLevel, levelNeeds, levelStages };
}
