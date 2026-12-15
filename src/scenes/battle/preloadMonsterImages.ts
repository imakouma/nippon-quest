import type Phaser from 'phaser';
import { battleCompanionDefinitions } from '../../core/battle/setup';
import type { Party } from '../../core/battle/types';
import { battleRosterUids } from '../../core/progression/bag';
import type { Area } from '../../core/content/schemas';
import { encounterCandidates, selectEncounterTable, zoneForMap } from '../../core/encounter/contentAdapter';
import { prepareHeroBattleTexture } from './heroAnimation';
import type { ContentIndex } from '../../core/content/loader';
import type { GameState } from '../../core/state/schema';
import { monsterFrameVisibleBounds } from './monsterStage';
import { monsterAnimationSpec } from '../../rendering/monsterAnimation';
import { monsterPortraitUrl } from '../../rendering/assetCatalog';
import { preloadMonsterAnimation } from './monsterAnimation';

const fieldWarmupXhr: Phaser.Types.Loader.XHRSettingsObject = { responseType: 'blob', timeout: 12_000 };
const warmedEncounterTables = new WeakSet<Phaser.Textures.TextureManager>();

/** フィールドのロード中に確定した敵、または最初の出現表だけを展開する。 */
export function preloadMapEncounterImages(
  scene: Phaser.Scene,
  mapKey: string,
  area: Area | undefined,
  expectedEnemyId?: string,
): void {
  const game = scene.registry.get('game') as GameState | undefined;
  if (!game) return;
  const enemy = game.battle.active?.launch.enemyId ?? expectedEnemyId;
  const zone = zoneForMap(mapKey);
  if (!zone && !enemy) return;
  prepareHeroBattleTexture(scene.textures, game.player);
  if (enemy) {
    queueEncounterVisuals(scene, [enemy], fieldWarmupXhr);
    return;
  }
  if (!area || !zone || warmedEncounterTables.has(scene.textures)) return;
  const table = selectEncounterTable(area, zone, null, null);
  const content = scene.registry.get('content') as ContentIndex | undefined;
  if (!table || !content) return;
  const candidates = encounterCandidates(table, {
    gated: content.unlockableMonsters,
    unlocked: game.progress.unlockedMonsters,
  });
  if (candidates.length === 0) return;
  warmedEncounterTables.add(scene.textures);
  queueEncounterVisuals(
    scene,
    candidates.map(({ monsterId }) => monsterId),
    fieldWarmupXhr,
  );
}

/** メニューと同じ画像を、今回の敵・交代可能な仲間のぶんだけ先読みする。 */
export function preloadMonsterImages(scene: Phaser.Scene, enemyId: string, providedParty?: Party): void {
  queueEncounterVisuals(scene, [enemyId], undefined, providedParty);
}

function queueEncounterVisuals(
  scene: Phaser.Scene,
  enemyIds: string[],
  xhrSettings?: Phaser.Types.Loader.XHRSettingsObject,
  providedParty?: Party,
): void {
  const content = scene.registry.get('content') as ContentIndex | undefined;
  const game = scene.registry.get('game') as GameState | undefined;
  const ids = new Set(enemyIds);
  for (const enemyId of ids) preloadMonsterAnimation(scene, enemyId, xhrSettings);
  if (xhrSettings) {
    scene.load.once('postprocess', () => {
      for (const id of enemyIds) {
        const spec = monsterAnimationSpec(id);
        if (spec && scene.textures.exists(spec.key))
          monsterFrameVisibleBounds(
            scene.textures,
            spec.key,
            spec.idle[0]!,
            spec.frameWidth,
            spec.frameHeight,
          );
      }
    });
  }
  const ally = game?.battle.active?.battleState.ally ?? providedParty;
  if (ally) {
    for (const member of ally.monsters) ids.add(member.refId);
  } else if (game && content) {
    for (const { companion } of battleCompanionDefinitions(game, content.monsters, battleRosterUids(game)))
      ids.add(companion.monsterId);
  }
  for (const id of ids) preloadMonsterPortrait(scene, content, id, xhrSettings);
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
  xhrSettings?: Phaser.Types.Loader.XHRSettingsObject,
): void {
  const monster = content?.monsters.get(id);
  const url = monsterPortraitUrl(id);
  if (monster && url && !scene.textures.exists(monster.spriteKey))
    scene.load.image(monster.spriteKey, url, xhrSettings);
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
