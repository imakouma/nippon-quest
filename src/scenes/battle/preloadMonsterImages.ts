import type Phaser from 'phaser';
import { battleCompanionDefinitions } from '../../core/battle/setup';
import type { Party } from '../../core/battle/types';
import { battleRosterUids } from '../../core/progression/bag';
import type { ContentIndex } from '../../core/content/loader';
import type { GameState } from '../../core/state/schema';
import { monsterPortraitUrl } from '../../rendering/assetCatalog';
import { preloadMonsterAnimation } from './monsterAnimation';

/** メニューと同じ画像を、今回の敵・交代可能な仲間のぶんだけ先読みする。 */
export function preloadMonsterImages(scene: Phaser.Scene, enemyId: string, providedParty?: Party): void {
  const content = scene.registry.get('content') as ContentIndex | undefined;
  const game = scene.registry.get('game') as GameState | undefined;
  const ids = new Set([enemyId]);
  const ally = game?.battle.active?.battleState.ally ?? providedParty;
  if (ally) {
    for (const member of ally.monsters) ids.add(member.refId);
  } else if (game && content) {
    for (const { companion } of battleCompanionDefinitions(game, content.monsters, battleRosterUids(game)))
      ids.add(companion.monsterId);
  }
  // 味方は背面の静止画を使う。前面アニメーションは今回の敵だけが必要。
  preloadMonsterAnimation(scene, enemyId);
  for (const id of ids) preloadMonsterPortrait(scene, content, id);
}

export function preloadMonsterVisual(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  id: string,
): void {
  preloadMonsterAnimation(scene, id);
  preloadMonsterPortrait(scene, content, id);
}

export function preloadMonsterPortrait(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  id: string,
): void {
  const monster = content?.monsters.get(id);
  const url = monsterPortraitUrl(id);
  if (monster && url && !scene.textures.exists(monster.spriteKey)) scene.load.image(monster.spriteKey, url);
}

/** フィールド演出中に読み込み、Battle の自動プリロードと同じ TextureManager を共有する。 */
export function prepareEncounterImages(
  scene: Phaser.Scene,
  enemyId: string,
  providedParty?: Party,
): Promise<void> {
  preloadMonsterImages(scene, enemyId, providedParty);
  const loader = scene.load;
  if (!loader.list.size && !loader.isLoading()) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      loader.off('complete', finish);
      scene.events.off('shutdown', finish);
      resolve();
    };
    loader.once('complete', finish);
    scene.events.once('shutdown', finish);
    loader.start();
  });
}
