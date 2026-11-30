export interface UnitRequirement {
  unit: string;
  total: number;
  left: number;
}

export function unitTraining(
  stages: readonly string[][],
  units: ReadonlyMap<string, UnitRequirement>,
  eligible: boolean,
  savedLevel: number,
) {
  const levelStages: { level: number; needs: UnitRequirement[] }[] = [];
  const cumulative = new Set<string>();
  let level = eligible ? savedLevel : 1;
  let nextLevel: number | null = null;
  let levelNeeds: UnitRequirement[] = [];

  for (const [index, ids] of stages.entries()) {
    if (!ids.length) break;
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
