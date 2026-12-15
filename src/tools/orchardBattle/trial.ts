import { act, createBattle } from '../../core/battle/engine';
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
export const skills = new Map(
  rawSkills
    .filter((s) => roster.some((m) => m.skills.includes(s.id)))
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
// Let the core resolve only the companion and enemy turns. No hero skill or saved game.
export function nextTurn(battle: BattleState, monsterIndex?: number) {
  return act(battle, monsterIndex === undefined ? { kind: 'wait' } : { kind: 'swap', monsterIndex }, deps);
}
