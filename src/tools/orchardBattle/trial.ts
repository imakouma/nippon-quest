import { act, createBattle } from '../../core/battle/engine';
import { elementMultiplier } from '../../core/battle/damage';
import { remainingSkillMp, skillMpLimit } from '../../core/battle/skillMp';
import { makeHero, makeMonster, makeParty } from '../../core/battle/factory';
import { makeEncounterEnemy } from '../../core/battle/setup';
import { evaluateBattleCommand } from '../../core/battle/commandEvaluation';
import { buildCommandOptions } from '../../scenes/battle/hudViews';
import type { BattleState, Command } from '../../core/battle/types';
import { STARTER_HERO_STATS } from '../../core/state/newGame';
import {
  itemSchema,
  monsterSchema,
  settingsSchema,
  elementTableSchema,
  skillSchema,
} from '../../core/content/schemas';
import rawSettings from '../../../content/balance/settings.json';
import rawElements from '../../../content/balance/elements.json';
import rawSkills from '../../../content/skills.json';
import dog from '../../../content/monsters/iwate-kagurabi.json';
import owl from '../../../content/monsters/iwate-kodamaru.json';
import ray from '../../../content/monsters/iwate-izumiko.json';
import apple from '../../../content/monsters/aomori-ringoron.json';
import tuna from '../../../content/items/aomori-oma-maguro.json';
import mana from '../../../content/items/common-mana-shizuku.json';
import charm from '../../../content/items/common-musubi-dama.json';
import ja from '../../../content/i18n/orchard-battle.json';

const settings = settingsSchema.parse(rawSettings);
const starters = [dog, owl, ray].map((m) => monsterSchema.parse(m));
const opponent = monsterSchema.parse(apple);
const roster = [...starters, opponent];
// Loan moves for this exhibition only. Automatic companion actions still use each starter’s own kit.
const loanMoves = new Map([
  [dog.id, ['sk-hono-no-mai', 'sk-kazoe-giri']],
  [owl.id, ['sk-happa-cutter', 'sk-bun-no-tsubasa']],
  [ray.id, ['sk-mizu-teppo', 'sk-shiraberu']],
]);
const loadouts = starters.map((m) => [...m.skills, ...(loanMoves.get(m.id) ?? [])]);
const subjects = ['kokugo', 'sansu', 'seikatsu', 'rika'] as const;
const burstIds = subjects.map((subject) => settings.subjectGauge.uniqueSkills[subject]!);
const moveIds = new Set([...loadouts.flat(), ...opponent.skills, ...burstIds]);
export const skills = new Map(
  rawSkills
    .filter((s) => moveIds.has(s.id) && s.effect === 'damage')
    .map((s) => [s.id, skillSchema.parse(s)]),
);
const deps = {
  settings,
  skills,
  elements: elementTableSchema.parse(rawElements),
  monsters: new Map(roster.map((m) => [m.id, m])),
  items: new Map([tuna, mana, charm].map((item) => [item.id, itemSchema.parse(item)])),
};
export function startOrchard() {
  const hero = makeHero(
    {
      name: ja.hero,
      level: 1,
      baseStats: STARTER_HERO_STATS,
      growth: settings.heroGrowth,
      skills: loadouts.flat(),
      equipment: {},
    },
    deps.items,
    new Map(),
  );
  const companions = starters.map((m) => makeMonster(m, 8, m.id));
  // Let the selected command resolve before an automatic hit can finish the encounter.
  hero.stats.spd = Math.max(...companions.map((m) => m.stats.spd)) + 1;
  // Use the longer encounter preset so even a super-effective pair can build a burst.
  return createBattle(
    {
      ally: makeParty(hero, companions, { [tuna.id]: 3, [mana.id]: 2, [charm.id]: 1 }),
      enemy: makeEncounterEnemy(opponent, 8, 6, settings.heroGrowth, 'normal', true),
      seed: 'orchard',
    },
    deps,
  );
}

export function orchardCommands(state: BattleState) {
  return buildCommandOptions({ state, deps, context: {} });
}

export function orchardItems(state: BattleState) {
  return [...deps.items.values()].map((item) => {
    const check = evaluateBattleCommand(
      state,
      { kind: 'item', itemId: item.id, hasActionResult: false },
      deps,
      { phase: 'selection' },
    );
    return { item, count: state.ally.items[item.id] ?? 0, disabled: !check.allowed };
  });
}

export function orchardCharges(state: BattleState) {
  return burstIds.map((id) => {
    const skill = skills.get(id)!;
    const value = state.player.subjectGauges[skill.subject];
    const ready = evaluateBattleCommand(state, { kind: 'skill', skillId: id }, deps, {
      phase: 'selection',
    }).allowed;
    return { skill, value, ready, boosted: state.companion?.passiveSkill?.subject === skill.subject };
  });
}

export function orchardMoves(battle: BattleState) {
  const { hero, activeMonsterIndex } = battle.ally;
  const ids = [...loadouts[activeMonsterIndex]!, 'attack'];
  return ids.map((id) => {
    const skill = skills.get(id);
    return {
      id,
      skill,
      mp: skill ? remainingSkillMp(hero.skillMp, id) : null,
      limit: skill ? skillMpLimit(id) : null,
      multiplier: elementMultiplier(skill?.element ?? hero.element, battle.enemy.element, deps.elements),
    };
  });
}

export function nextTurn(state: BattleState, command: Command) {
  if (
    command.kind === 'skill' &&
    !burstIds.includes(command.skillId) &&
    !orchardMoves(state).some((m) => m.skill?.id === command.skillId)
  ) {
    return { state, events: [] };
  }
  return act(state, command, deps);
}
