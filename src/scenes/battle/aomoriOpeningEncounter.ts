import { aomoriRescueAt } from '../overworld/aomoriRescueRoute';
import { aomoriMusubiPending, AOMORI_MUSUBI_WILD } from '../../core/progression/aomoriKodamaru';
import type { BattleEvent, BattleState } from '../../core/battle/types';
import { t } from '../../ui/i18n';
import { aomoriKodamaruPhase, KODAMARU_ID, SANNAI_RESCUE_ENEMY } from '../../core/progression/aomoriKodamaru';
import type Phaser from 'phaser';
import { preloadMonsterPortrait } from './preloadMonsterImages';
import { makeMonster } from '../../core/battle/factory';
import type { BattleRulesetId } from '../../core/battle/ruleset';
import { makeEncounterEnemy } from '../../core/battle/setup';
import type { Party } from '../../core/battle/types';
import type { ContentIndex } from '../../core/content/loader';
import type { Monster } from '../../core/content/schemas';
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
  const rescue = openingRescue(launch, game);
  const kagurabi = rescue && content.monsters.get(rescue.guest);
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
  if (rescue?.id !== 'nebuta' && kagurabi) {
    const guest = ally.monsters[0]!;
    guest.stats.spd = Math.max(guest.stats.spd, ally.hero.stats.spd + 1, enemy.stats.spd + 1);
  }
  if (rescue?.id === 'nebuta') enemy.skills = enemy.skills.filter((id) => id === 'sk-hono-no-mai');
  return enemy;
}

function openingRescue(launch: BattleLaunchData, game: GameState) {
  if (launch.encounterSource?.type !== 'region-boss') return undefined;
  const rescue = aomoriRescueAt(game, 'aomori', launch.encounterSource.regionId);
  return rescue?.enemy === launch.enemyId ? rescue : undefined;
}

export function isKodamaruRescue(launch: BattleLaunchData, game: GameState): boolean {
  return (
    launch.encounterSource?.type === 'region-boss' &&
    launch.encounterSource.regionId === 'sannai' &&
    launch.enemyId === SANNAI_RESCUE_ENEMY &&
    aomoriKodamaruPhase(game) === 'rescue'
  );
}

function rivalRematchSupport(launch: BattleLaunchData, game: GameState) {
  if (launch.encounterSource.type !== 'aomori-rival' || game.progress.counters['story.aomori.riku'] !== 1)
    return;
  return game.party.owned.find(({ uid }) =>
    game.progress.eventsDone.includes('story.aomori.musubi.' + uid.replace('#', '.')),
  );
}

export function preloadOpeningGuest(scene: Phaser.Scene, launch: BattleLaunchData): void {
  const game = scene.registry.get('game') as GameState | undefined;
  if (!game) return;
  const content = scene.registry.get('content') as ContentIndex | undefined;
  const rescue = openingRescue(launch, game);
  if (rescue) preloadMonsterPortrait(scene, content, rescue.guest);
  if (isKodamaruRescue(launch, game)) preloadMonsterPortrait(scene, content, KODAMARU_ID);
  const support = rivalRematchSupport(launch, game);
  if (support) preloadMonsterPortrait(scene, content, support.monsterId);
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

function isAomoriMusubi(launch: BattleLaunchData, game: GameState): boolean {
  return (
    launch.encounterSource.type === 'random' &&
    aomoriMusubiPending(game) &&
    AOMORI_MUSUBI_WILD.some((id) => id === launch.enemyId)
  );
}

export async function explainRival(
  scene: Phaser.Scene,
  launch: BattleLaunchData,
  game: GameState,
  events: BattleEvent[],
  narrate: (line: string, mode: 'wait') => Promise<void>,
): Promise<void> {
  if (
    launch.encounterSource.type !== 'aomori-rival' ||
    game.progress.counters['story.aomori.riku'] ||
    scene.data.get('aomori-rival-tip') ||
    !events.some((event) => event.t === 'damage' && event.elementMult > 1)
  )
    return;
  scene.data.set('aomori-rival-tip', true);
  await narrate(t('field.aomoriRoute.shioriWeakness'), 'wait');
  await narrate(t('field.aomoriRoute.shioriEncouragement'), 'wait');
}

export function applyAomoriBattleTutorial(
  launch: BattleLaunchData,
  game: GameState,
  content: ContentIndex,
  state: BattleState,
) {
  if (isAomoriMusubi(launch, game)) {
    const item = 'common-musubi-dama';
    state.ally.items[item] = game.inventory[item] ?? 0;
    state.guaranteedMusubi = true;
  }
  const support = rivalRematchSupport(launch, game);
  if (!support) return;
  const def = content.monsters.get(support.monsterId);
  if (!def) return;
  if (!state.ally.monsters.some(({ id }) => id === support.uid)) {
    const guest = makeMonster(def, support.level, support.uid);
    guest.name = support.nickname ?? guest.name;
    guest.skillMp = { ...support.skillMp };
    state.ally.monsters.push(guest);
  }
  state.scriptedSupportId = support.uid;
}
