import { assignedSkillLevel, MULTIPLICATION_HAMMER_ID } from '../progression/assignedSkillTraining';
import type { Party } from '../battle/types';
import type { GameState } from './schema';

const retired = 'sk-math-4-multiply';

function replaceHammer(ids: string[], from = retired, to = MULTIPLICATION_HAMMER_ID): string[] {
  if (!ids.includes(from)) return ids;
  let found = false;
  return ids.flatMap((id) => {
    if (id !== from && id !== to) return [id];
    if (found) return [];
    found = true;
    return [to];
  });
}

function migrateParty(party: Party): void {
  for (const member of [party.hero, ...party.monsters]) member.skills = replaceHammer(member.skills);
}

/** The grade-four version used to hit harder than the grade-three version at the same level. */
export function migrateMultiplicationHammer(game: GameState): void {
  const { player } = game;
  const counters = game.progress.counters;
  const oldLevelKey = 'math-level:' + retired;
  const oldTrainingKey = 'math-training:' + retired;
  const levelKey = 'math-level:' + MULTIPLICATION_HAMMER_ID;
  const trainingKey = 'math-training:' + MULTIPLICATION_HAMMER_ID;
  if (player.skills.includes(retired) || counters[oldLevelKey]) {
    const legacyLevel = counters['math-unit-levels'] ? 1 : assignedSkillLevel(counters[oldTrainingKey] ?? 0);
    const oldLevel = Math.max(legacyLevel, counters[oldLevelKey] ?? 1);
    counters[levelKey] = Math.max(counters[levelKey] ?? 1, Math.min(4, oldLevel + 1));
  }
  if (counters[oldTrainingKey]) {
    counters[trainingKey] = Math.max(counters[trainingKey] ?? 0, counters[oldTrainingKey]);
  }
  delete counters[oldLevelKey];
  delete counters[oldTrainingKey];
  player.skills = replaceHammer(player.skills);
  if (player.skillLoadout) {
    player.skillLoadout.charge = replaceHammer(player.skillLoadout.charge);
    player.skillLoadout.normal = replaceHammer(player.skillLoadout.normal);
  }

  const battle = game.battle.active;
  if (!battle) return;
  migrateParty(battle.battleState.ally);
  battle.battleState.enemy.skills = replaceHammer(battle.battleState.enemy.skills);
  if (battle.battleState.companion?.activeSkill === retired)
    battle.battleState.companion.activeSkill = MULTIPLICATION_HAMMER_ID;
  const phase = battle.phase;
  if (
    phase.kind === 'resolved-command' &&
    phase.command.kind === 'skill' &&
    phase.command.skillId === retired
  )
    phase.command.skillId = MULTIPLICATION_HAMMER_ID;
  if (battle.launch.kind === 'tutorial') {
    migrateParty(battle.launch.party);
    for (const query of battle.launch.scriptedQuestions) {
      if (query.tags)
        query.tags = replaceHammer(query.tags, 'assigned:' + retired, 'assigned:' + MULTIPLICATION_HAMMER_ID);
    }
  }
}
