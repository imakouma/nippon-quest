interface AtlasSkill {
  id: string;
  requires: readonly string[];
  levels: readonly (readonly string[])[];
}

export interface AtlasLink {
  from: string;
  to: string;
  kind: 'growth' | 'question';
}

export function buildAtlasLinks(
  skills: readonly AtlasSkill[],
  units: Readonly<Record<string, { before: readonly string[] }>>,
  weights: Readonly<Record<string, Readonly<Record<string, number>>>>,
): AtlasLink[] {
  function includeUnit(unit: string, gates: Set<string>) {
    if (gates.has(unit) || !units[unit]) return;
    gates.add(unit);
    for (const prerequisite of units[unit].before) includeUnit(prerequisite, gates);
  }
  const nodes = skills.map((skill) => {
    const gates = new Set<string>();
    for (const unit of skill.requires) includeUnit(unit, gates);
    return { skill, gates, growthUnits: new Set(skill.levels.flat()) };
  });

  const questionParents = new Map<string, string[]>();
  const growthParents = new Map<string, Set<string>>();
  for (const upper of nodes) {
    // Strict containment rules out self-links, skills learned together and unordered branches.
    const earlier = nodes.filter(
      (lower) =>
        lower.gates.size < upper.gates.size && [...lower.gates].every((unit) => upper.gates.has(unit)),
    );
    const points = new Map<string, number>();
    const growth = new Set<string>();
    for (const unit of upper.skill.requires) {
      let representative: string | undefined;
      let mostQuestions = 0;
      for (const lower of earlier) {
        if (lower.growthUnits.has(unit) && !lower.gates.has(unit)) growth.add(lower.skill.id);
        const count = weights[unit]?.[lower.skill.id] ?? 0;
        // Keep the first skill in catalog order on a tie, just like the original map.
        if (count > mostQuestions) {
          representative = lower.skill.id;
          mostQuestions = count;
        }
      }
      if (representative !== undefined)
        points.set(representative, (points.get(representative) ?? 0) + mostQuestions);
    }
    const ranked = [...points].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    questionParents.set(upper.skill.id, ranked);
    growthParents.set(upper.skill.id, growth);
  }

  // Every parent has strictly fewer prerequisites, so its ancestors are known at this point.
  const ancestors = new Map<string, Set<string>>();
  for (const { skill } of [...nodes].sort((a, b) => a.gates.size - b.gates.size)) {
    const found = new Set<string>();
    for (const parent of growthParents.get(skill.id)!) {
      found.add(parent);
      for (const ancestor of ancestors.get(parent)!) found.add(ancestor);
    }
    ancestors.set(skill.id, found);
  }

  const links: AtlasLink[] = [];
  for (const { id: to } of skills) {
    const representatives = questionParents.get(to)!;
    const growth = growthParents.get(to)!;
    // Keep the old representative order, including any links that also have an indirect path.
    for (const from of representatives)
      links.push({ from, to, kind: growth.has(from) ? 'growth' : 'question' });
    for (const from of growth) {
      if (representatives.includes(from)) continue;
      const indirect = [...growth].some((parent) => ancestors.get(parent)!.has(from));
      if (!indirect) links.push({ from, to, kind: 'growth' });
    }
  }
  return links;
}
