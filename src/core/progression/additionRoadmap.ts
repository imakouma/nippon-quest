import { assignedSkillLevel } from './assignedSkillTraining';
import { canonicalUnitId } from '../learning/unitAliases';
import type { GameState } from '../state/schema';
import { assignedSkillForQuestion } from './subjectSkillAssignments';

const prerequisites = {
  'sk-tashizan-giri': ['sansu.g1.legacy-math-1-1'],
  'sk-math-1-08': ['sansu.g1.tashizan', 'sansu.g1.hikizan', 'sansu.g1.kuriagari-kurisagari'],
};
const requiredUnits = new Set(Object.values(prerequisites).flat());
type Entry = { id: string; unit: string };

export function isAdditionRoadmapSkill(id: string): boolean {
  return Object.hasOwn(prerequisites, id);
}

/** Use only playable questions in the grade-one bank, including legacy unit aliases. */
export interface AdditionSkillChange {
  id: string;
  level: number;
  learned: boolean;
}

export function recordAdditionPerfect(
  state: GameState,
  question: Entry,
  questions: readonly Entry[],
): AdditionSkillChange[] {
  const counters = state.progress.counters;
  const prefix = 'addition-perfect:';
  const skill = assignedSkillForQuestion('sansu', question.id);
  const unit = canonicalUnitId(question.unit);
  if (!requiredUnits.has(unit) && !(skill && isAdditionRoadmapSkill(skill))) return [];
  if (!counters['addition-history-imported']) {
    const byId = new Map(questions.map((q) => [q.id, q]));
    for (const event of state.learning.attempts) {
      const previous = byId.get(event.questionId);
      if (event.score !== 1 || !previous) continue;
      const assigned = assignedSkillForQuestion('sansu', previous.id);
      if (requiredUnits.has(canonicalUnitId(previous.unit)) || (assigned && isAdditionRoadmapSkill(assigned)))
        counters[prefix + previous.id] = 1;
    }
    counters['addition-history-imported'] = 1;
  }
  counters[prefix + question.id] = 1;
  const remaining = new Set<string>();
  const present = new Set<string>();
  const trained = new Map<string, number>();
  for (const q of questions) {
    const u = canonicalUnitId(q.unit);
    present.add(u);
    if (!counters[prefix + q.id]) remaining.add(u);
    else {
      const assigned = assignedSkillForQuestion('sansu', q.id);
      if (assigned) trained.set(assigned, (trained.get(assigned) ?? 0) + 1);
    }
  }
  const changes: AdditionSkillChange[] = [];
  for (const [id, units] of Object.entries(prerequisites)) {
    const key = 'math-training:' + id;
    const oldLevel = assignedSkillLevel(counters[key] ?? 0);
    counters[key] = Math.max(counters[key] ?? 0, Math.min(8, trained.get(id) ?? 0));
    const learned =
      !state.player.skills.includes(id) && units.every((u) => present.has(u) && !remaining.has(u));
    if (learned) state.player.skills.push(id);
    const level = assignedSkillLevel(counters[key]);
    if (learned || (state.player.skills.includes(id) && level > oldLevel))
      changes.push({ id, level, learned });
  }
  return changes;
}
