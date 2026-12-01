import settings from '../../../content/balance/settings.json' with { type: 'json' };
import { assignedSkillLevel, MULTIPLICATION_HAMMER_ID } from '../progression/assignedSkillTraining';
import { retiredMathSkillIds } from '../progression/mathSkillAliases';
import type { Party } from '../battle/types';
import type { GameState } from './schema';

// v17's upper rank powers were 116/128/139/150 (fraction/chart) and 167/183/199/215 (abacus).
// Each entry is the first v18 rank that preserves both old power and accuracy.
const upperRankEquivalents = new Map<string, readonly number[]>([
  ['sk-math-2-06', [4, 4, 5, 5]],
  ['sk-math-3-04', [4, 5, 6, 6]],
  ['sk-math-3-12', [4, 4, 5, 5]],
]);
const aliases = new Map(Object.entries(retiredMathSkillIds));
// These were the only other lines whose power scale changed in v18. Freeze the migration
// targets so later edits to the curriculum cannot move a v17 player twice.
const expandedInV18 = [
  {
    cap: 5,
    ids: [
      'sk-kuku-rush',
      'sk-math-1-06',
      'sk-math-2-03',
      'sk-math-2-04',
      'sk-math-3-02',
      'sk-math-3-09',
      'sk-math-4-02',
      'sk-math-4-05',
      'sk-math-4-10',
      'sk-math-4-11',
      'sk-math-5-01',
      'sk-math-5-04',
      'sk-math-5-05',
      'sk-math-5-06',
      'sk-math-5-07',
      'sk-math-5-08',
      'sk-math-5-09',
      'sk-math-5-11',
      'sk-math-5-13',
      'sk-math-6-01',
      'sk-math-6-02',
      'sk-math-6-05',
      'sk-math-6-06',
      'sk-math-6-07',
      'sk-math-6-08',
      'sk-math-6-10',
      'sk-math-4-ratio',
      'sk-math-6-area',
      'sk-math-6-fraction-time',
    ],
  },
  { cap: 6, ids: ['sk-math-1-08', 'sk-math-2-12', 'sk-math-4-06', 'sk-math-4-position'] },
];

const abacus = 'sk-math-3-04';

function canonicalIds(ids: string[], prefix = ''): string[] {
  const merged = new Set<string>();
  const normalized = ids.map((value) => {
    const replacement = value.startsWith(prefix) && aliases.get(value.slice(prefix.length));
    if (!replacement) return value;
    const id = prefix + replacement;
    merged.add(id);
    return id;
  });
  return merged.size ? normalized.filter((id, i) => !merged.has(id) || normalized.indexOf(id) === i) : ids;
}

function migrateParty(party: Party): void {
  for (const member of [party.hero, ...party.monsters]) member.skills = canonicalIds(member.skills);
}

function migrateSkillReferences(game: GameState): void {
  const { player } = game;
  player.skills = canonicalIds(player.skills);
  const loadout = player.skillLoadout;
  if (loadout) {
    loadout.normal = canonicalIds(loadout.normal);
    loadout.charge = canonicalIds(loadout.charge);
    // The lower-grade abacus used an ordinary slot. Preserve existing charge choices first.
    if (loadout.normal.includes(abacus)) {
      loadout.normal = loadout.normal.filter((id) => id !== abacus);
      if (loadout.charge.length < 2 && !loadout.charge.includes(abacus)) loadout.charge.push(abacus);
    }
  }
  const battle = game.battle.active;
  if (!battle) return;
  const hero = battle.battleState.ally.hero;
  migrateParty(battle.battleState.ally);
  if (battle.launch.kind !== 'tutorial' && hero.skillLoadoutActive && hero.skills.includes(abacus)) {
    const charges = loadout?.charge ?? Object.values(settings.subjectGauge.uniqueSkills);
    if (hero.skills.filter((id) => id !== abacus && charges.includes(id)).length >= 2)
      hero.skills = hero.skills.filter((id) => id !== abacus);
  }
  battle.battleState.enemy.skills = canonicalIds(battle.battleState.enemy.skills);
  const companion = battle.battleState.companion;
  if (companion?.activeSkill)
    companion.activeSkill = aliases.get(companion.activeSkill) ?? companion.activeSkill;
  const phase = battle.phase;
  if (phase.kind === 'resolved-command' && phase.command.kind === 'skill') {
    phase.command.skillId = aliases.get(phase.command.skillId) ?? phase.command.skillId;
    if (phase.command.skillId === abacus) {
      const selectedByHero = !phase.command.actorId || phase.command.actorId === hero.id;
      const available = !selectedByHero || hero.skills.includes(abacus);
      // The question's result is already recorded. Let the player choose again without spending a turn.
      if (!available || battle.battleState.player.subjectGauges.sansu < 50)
        battle.phase = { kind: 'awaiting-command' };
    }
  }
  if (battle.launch.kind === 'tutorial') {
    migrateParty(battle.launch.party);
    for (const query of battle.launch.scriptedQuestions) {
      if (query.tags) query.tags = canonicalIds(query.tags, 'assigned:');
    }
  }
}

/** Convert earned skill ranks only; school mastery and individual answers remain independent. */
export function migrateMathSkillStages(game: GameState): void {
  const counters = game.progress.counters;
  const learned = new Set(game.player.skills);
  const previousLevel = (id: string) => {
    const saved = counters['math-level:' + id];
    if (!learned.has(id) && !saved) return 0;
    const legacy = counters['math-unit-levels']
      ? 1
      : assignedSkillLevel(counters['math-training:' + id] ?? 0);
    return Math.min(4, Math.max(saved ?? 1, legacy));
  };
  for (const { cap, ids } of expandedInV18) {
    for (const id of ids) {
      const rank = previousLevel(id);
      if (rank > 1) counters['math-level:' + id] = 1 + Math.ceil(((rank - 1) * (cap - 1)) / 3);
    }
  }
  for (const [oldId, id] of aliases) {
    const retiredLevel = previousLevel(oldId);
    const key = 'math-level:' + id;
    if (id === MULTIPLICATION_HAMMER_ID) {
      // v16's grade-four hammer already had power 140 at Lv1 and 180 at Lv4.
      // A v17 canonical hammer can already have six ranks.
      if (retiredLevel > 0) counters[key] = Math.max(counters[key] ?? 1, Math.min(4, retiredLevel + 1));
    } else {
      const level = Math.max(previousLevel(id), upperRankEquivalents.get(id)?.[retiredLevel - 1] ?? 1);
      if (level > 1) counters[key] = level;
    }
    const training = counters['math-training:' + oldId];
    if (training) counters['math-training:' + id] = Math.max(counters['math-training:' + id] ?? 0, training);
    delete counters['math-training:' + oldId];
    delete counters['math-level:' + oldId];
  }
  migrateSkillReferences(game);
}
