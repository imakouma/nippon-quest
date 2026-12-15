import { act, createBattle } from '../../core/battle/engine';
import { elementMultiplier } from '../../core/battle/damage';
import { remainingSkillMp, skillMpLimit } from '../../core/battle/skillMp';
import { makeHero, makeMonster, makeParty } from '../../core/battle/factory';
import { makeEncounterEnemy } from '../../core/battle/setup';
import type { BattleState } from '../../core/battle/types';
import { STARTER_HERO_STATS } from '../../core/state/newGame';
import { monsterSchema, settingsSchema, elementTableSchema, skillSchema } from '../../core/content/schemas';
import rawSettings from '../../../content/balance/settings.json';
import rawElements from '../../../content/balance/elements.json';
import rawSkills from '../../../content/skills.json';
import dog from '../../../content/monsters/iwate-kagurabi.json';
import owl from '../../../content/monsters/iwate-kodamaru.json';
import ray from '../../../content/monsters/iwate-izumiko.json';
import apple from '../../../content/monsters/aomori-ringoron.json';

const settings = settingsSchema.parse(rawSettings);
const starters = [dog, owl, ray].map((m) => monsterSchema.parse(m));
const opponent = monsterSchema.parse(apple);
const roster = [...starters, opponent];
// Loan moves for this exhibition only. Keep the real starter kits for automatic turns on swap.
const loanMoves = new Map([
  [dog.id, ['sk-hono-no-mai', 'sk-kazoe-giri']],
  [owl.id, ['sk-happa-cutter', 'sk-bun-no-tsubasa']],
  [ray.id, ['sk-mizu-teppo', 'sk-shiraberu']],
]);
const moveIds = new Set([...roster.flatMap((m) => m.skills), ...Array.from(loanMoves.values()).flat()]);
export const skills = new Map(
  rawSkills
    .filter((s) => moveIds.has(s.id) && s.effect === 'damage' && s.costGauge === 0)
    .map((s) => [s.id, skillSchema.parse(s)]),
);
const deps = {
  settings,
  skills,
  elements: elementTableSchema.parse(rawElements),
  monsters: new Map(roster.map((m) => [m.id, m])),
  items: new Map(),
};
export function startOrchard() {
  const hero = makeHero(
    {
      name: '',
      level: 1,
      baseStats: STARTER_HERO_STATS,
      growth: settings.heroGrowth,
      skills: [],
      equipment: {},
    },
    deps.items,
    new Map(),
  );
  return createBattle(
    {
      ally: makeParty(
        hero,
        starters.map((m) => makeMonster(m, 8, m.id)),
      ),
      enemy: makeEncounterEnemy(opponent, 8, 3, settings.heroGrowth, 'normal', true),
      seed: 'orchard',
    },
    deps,
  );
}
export function orchardMoves(battle: BattleState) {
  const active = battle.ally.monsters[battle.ally.activeMonsterIndex]!;
  const ids = [...active.skills, ...(loanMoves.get(active.refId) ?? []), 'attack'];
  return ids.map((id) => {
    const skill = skills.get(id);
    return {
      id,
      skill,
      mp: skill ? remainingSkillMp(active.skillMp, id) : null,
      limit: skill ? skillMpLimit(id) : null,
      multiplier: elementMultiplier(skill?.element ?? active.element, battle.enemy.element, deps.elements),
    };
  });
}

export function nextTurn(battle: BattleState, choice?: number | string) {
  if (typeof choice === 'number') return act(battle, { kind: 'swap', monsterIndex: choice }, deps);
  if (choice === undefined) return act(battle, { kind: 'wait' }, deps);
  const move = orchardMoves(battle).find((m) => m.id === choice);
  if (!move || move.mp === 0 || (!move.skill && choice !== 'attack')) return { state: battle, events: [] };

  // The companion already acts once on wait. Limit that slot to the chosen move
  // for this turn only, so the hero doesn't cast a second attack.
  const { ally } = battle;
  const index = ally.activeMonsterIndex;
  const monsters = [...ally.monsters];
  const actor = monsters[index]!;
  monsters[index] = { ...actor, skills: move.skill ? [move.id] : [] };
  const result = act({ ...battle, ally: { ...ally, monsters } }, { kind: 'wait' }, deps);
  result.state.ally.monsters[index]!.skills = [...actor.skills];
  return result;
}
