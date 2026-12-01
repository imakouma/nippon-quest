import { t } from '../../ui/i18n';
import { aomoriKodamaruPhase, KODAMARU_ID, SANNAI_RESCUE_ENEMY } from '../../core/progression/aomoriKodamaru';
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
  const kodamaru = isKodamaruRescue(launch, game);
  const kagurabi = isKagurabiRescue(launch, game) || kodamaru ? content.monsters.get(KAGURABI_ID) : undefined;
  if (kagurabi) {
    ally.activeMonsterIndex = 0;
    const guest = makeMonster(kagurabi, launch.level, 'aomori-guest-kagurabi');
    ally.monsters.unshift(guest);
    if (kodamaru) {
      guest.buffs.def = { mult: 1.5, turns: 2 };
      ally.hero.buffs.def = { mult: 1.5, turns: 2 };
    }
  }
  const enemy = makeEncounterEnemy(
    def,
    launch.level,
    game.learning.grade,
    content.settings.heroGrowth,
    ruleset,
    (ally.monsters[ally.activeMonsterIndex]?.hp ?? 0) > 0,
  );
  if (kodamaru && kagurabi) {
    const guest = ally.monsters[0]!;
    guest.stats.spd = Math.max(guest.stats.spd, ally.hero.stats.spd + 1, enemy.stats.spd + 1);
  }
  if (kagurabi && !kodamaru) enemy.skills = enemy.skills.filter((id) => id === 'sk-hono-no-mai');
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

export function isKodamaruRescue(launch: BattleLaunchData, game: GameState): boolean {
  return (
    launch.encounterSource?.type === 'region-boss' &&
    launch.encounterSource.regionId === 'sannai' &&
    launch.enemyId === SANNAI_RESCUE_ENEMY &&
    aomoriKodamaruPhase(game) === 'rescue'
  );
}

export function preloadOpeningGuest(scene: Phaser.Scene, launch: BattleLaunchData): void {
  const game = scene.registry.get('game') as GameState | undefined;
  if (!game) return;
  const content = scene.registry.get('content') as ContentIndex | undefined;
  if (isKagurabiRescue(launch, game) || isKodamaruRescue(launch, game))
    preloadMonsterVisual(scene, content, KAGURABI_ID);
  if (isKodamaruRescue(launch, game)) preloadMonsterVisual(scene, content, KODAMARU_ID);
}

export async function guard(
  scene: Phaser.Scene,
  launch: BattleLaunchData,
  game: GameState,
  at: { x: number; y: number },
  narrate: (line: string, mode: 'wait') => Promise<void>,
): Promise<void> {
  if (!isKodamaruRescue(launch, game)) return;
  const content = scene.registry.get('content') as ContentIndex | undefined;
  const key = content?.monsters.get(KODAMARU_ID)?.spriteKey;
  const guest =
    key && scene.textures.exists(key)
      ? scene.add
          .image(at.x + 45, at.y - 24, key)
          .setDisplaySize(55, 55)
          .setDepth(20)
      : undefined;
  try {
    await narrate(t('field.aomoriOpening.kodamaruGuard'), 'wait');
  } finally {
    guest?.destroy();
  }
}
