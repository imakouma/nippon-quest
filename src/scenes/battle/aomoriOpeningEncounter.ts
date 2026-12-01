import type Phaser from 'phaser';
import { preloadMonsterVisual } from './preloadMonsterImages';
import { makeMonster } from '../../core/battle/factory';
import type { BattleRulesetId } from '../../core/battle/ruleset';
import { makeEncounterEnemy } from '../../core/battle/setup';
import type { Party } from '../../core/battle/types';
import type { ContentIndex } from '../../core/content/loader';
import type { Monster } from '../../core/content/schemas';
import { aomoriKagurabiPhase, KAGURABI_ID } from '../../core/progression/aomoriKagurabi';
import type { GameState } from '../../core/state/schema';
import type { BattleLaunchData } from './contracts';

/** 救援戦の助っ人はバトル内でだけ参加する。正式な仲間の登録は相棒選びで行う。 */
export function prepareOpeningEncounter(
  launch: BattleLaunchData,
  game: GameState,
  content: ContentIndex,
  ally: Party,
  def: Monster,
  ruleset: BattleRulesetId,
) {
  const kagurabi = isKagurabiRescue(launch, game) ? content.monsters.get(KAGURABI_ID) : undefined;
  if (kagurabi) {
    ally.activeMonsterIndex = 0;
    ally.monsters.unshift(makeMonster(kagurabi, launch.level, 'aomori-guest-kagurabi'));
  }
  const enemy = makeEncounterEnemy(
    def,
    launch.level,
    game.learning.grade,
    content.settings.heroGrowth,
    ruleset,
    (ally.monsters[ally.activeMonsterIndex]?.hp ?? 0) > 0,
  );
  if (kagurabi) enemy.skills = enemy.skills.filter((id) => id === 'sk-hono-no-mai');
  return enemy;
}

function isKagurabiRescue(launch: BattleLaunchData, game: GameState): boolean {
  return (
    launch.encounterSource?.type === 'region-boss' &&
    launch.encounterSource.regionId === 'nebuta' &&
    launch.enemyId === 'aomori-nebuta-musha' &&
    aomoriKagurabiPhase(game) === 'rescue'
  );
}

export function preloadOpeningGuest(scene: Phaser.Scene, launch: BattleLaunchData): void {
  const game = scene.registry.get('game') as GameState | undefined;
  if (
    game &&
    isKagurabiRescue(launch, game) &&
    !game.party.owned.some(({ monsterId }) => monsterId === KAGURABI_ID)
  ) {
    preloadMonsterVisual(scene, scene.registry.get('content') as ContentIndex | undefined, KAGURABI_ID);
  }
}
