import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Area, Monster } from '../../core/content/schemas';
import { regionBossDefeated } from '../../core/progression/route';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state/schema';
import type { RegionBoss } from './sceneTypes';
import { monsterPortraitUrl } from '../../rendering/assetCatalog';
import { monsterAnimationSpec } from '../../rendering/monsterAnimation';
import { MONSTER_SIZE } from '../../rendering/battle/pixelArt';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../rendering/overworld/terrainMeshGeometry';
import { monsterBodyOrigin, monsterImageScale } from '../../rendering/monsterImageScale';
import { createMonsterSprite } from '../battle/monsterAnimation';
import { ensureMonsterTexture, monsterFrameVisibleBounds } from '../battle/monsterStage';
import { aomoriRescueAt } from './aomoriRescueRoute';
import { loadQueuedImages, preloadMonsterVisual } from '../battle/preloadMonsterImages';

export function preloadRegionBossVisuals(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  areaId: string,
  game: GameState | undefined,
  { revealAll = false, allowResume = false } = {},
) {
  const battle = game?.battle.active;
  if (
    allowResume &&
    battle &&
    battle.phase.kind !== 'settled' &&
    content?.monsters.has(battle.launch.enemyId)
  )
    return deferRegionBossVisuals(scene, content);
  for (const region of content?.areas.get(areaId)?.regions ?? []) {
    if (region.boss && (revealAll || !regionBossDefeated(game?.progress, areaId, region.id)))
      preloadMonsterVisual(
        scene,
        content,
        aomoriRescueAt(game, areaId, region.id)?.enemy ?? region.boss.monsterId,
      );
  }
}

/** 保存戦闘に入る前はボスの位置だけを表示し、フィールドへ戻ったら実画像に差し替える。 */
function deferRegionBossVisuals(scene: Phaser.Scene, content: ContentIndex) {
  const pending: Array<() => void> = [];
  let disposed = false;
  const restore = () => {
    for (const load of pending.splice(0)) load();
  };
  scene.events.once('resume', restore);
  scene.events.once('shutdown', () => {
    disposed = true;
    pending.length = 0;
    scene.events.off('resume', restore);
  });

  return {
    restore,
    marker(x: number, y: number, monster: Monster, present: () => boolean) {
      const placeholder = scene.add
        .image(x, y - 1, 'fld.boss.q')
        .setDepth(y)
        .setData(ENEMY_BILLBOARD_DATA_KEY, true)
        .setData('fieldBossId', monster.id);
      const parts = [placeholder];
      const sheet = monsterAnimationSpec(monster.id)?.key;
      function refresh(finished: boolean) {
        const current = parts[0]!;
        if (disposed || !current.active || !present()) return;
        const key = sheet && scene.textures.exists(sheet) ? sheet : monster.spriteKey;
        if (current.texture.key === key || (!finished && !scene.textures.exists(key))) return;
        parts[0] = createMonsterBody(scene, x, y, monster).setName(current.name);
        current.destroy();
      }
      pending.push(() => {
        const keys = preloadMonsterVisual(scene, content, monster.id);
        let remaining = keys.length;
        // 外部の立ち絵がない敵は、シートが届くまでキャラクター固有のドット絵を使う。
        refresh(remaining === 0 || !monsterPortraitUrl(monster.id));
        for (const key of keys) {
          void loadQueuedImages(scene, [key]).then(() => {
            remaining--;
            refresh(remaining === 0);
          });
        }
      });
      return { parts };
    },
  };
}

/** 撃破・開発者表示を考慮し、通常プレイで戦えるぬしだけを占有マスに登録する。 */
export function placeRegionBoss(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  game: GameState | undefined,
  area: Area | undefined,
  regionId: string,
  placement: {
    x: number;
    y: number;
    tile: number;
    bosses: Map<number, RegionBoss>;
    blocked: Set<number>;
    revealAll: boolean;
    deferred: ReturnType<typeof preloadRegionBossVisuals>;
  },
): void {
  const region = area?.regions.find((r) => r.id === regionId);
  if (!area || !region?.boss) return;
  const { x, y, tile, bosses, blocked, revealAll, deferred } = placement;
  if (!revealAll && regionBossDefeated(game?.progress, area.id, regionId)) return;
  const enemy = aomoriRescueAt(game, area.id, regionId)?.enemy ?? region.boss.monsterId;
  const def = content?.monsters.get(enemy);
  if (!def) return;
  const marker = deferred?.marker(x, y, def, () => revealAll || bosses.has(tile)) ?? {
    parts: [createMonsterBody(scene, x, y, def)],
  };
  if (revealAll) {
    for (const part of marker.parts) part.setName(`region-boss:${regionId}`);
  } else {
    blocked.add(tile);
    bosses.set(tile, { regionId, region, boss: { tile, def, ...marker } });
  }
}

/** 汎用のボスをオーラ付きのマークで表示する。 */
export function createBossMarker(scene: Phaser.Scene, x: number, y: number, rng: Rng, monsterId: string) {
  const aura = scene.add.image(x, y + 5, 'fld.boss.aura').setDepth(2);
  scene.tweens.add({
    targets: aura,
    alpha: 0.35,
    yoyo: true,
    repeat: -1,
    duration: 500,
    ease: 'Stepped',
    easeParams: [2],
  });
  const glow = scene.add
    .image(x, y - 1, 'fld.boss.glow')
    .setAlpha(0.45)
    .setDepth(y - 2);
  scene.tweens.add({
    targets: glow,
    alpha: 0.2,
    yoyo: true,
    repeat: -1,
    duration: 450,
    ease: 'Stepped',
    easeParams: [3],
  });
  const halo = scene.add.image(x, y - 1, 'fld.boss.halo').setDepth(y - 1);
  const mark = scene.add
    .image(x, y - 1, 'fld.boss.q')
    .setDepth(y)
    .setData(ENEMY_BILLBOARD_DATA_KEY, true)
    .setData('fieldBossId', monsterId);
  scene.tweens.add({
    targets: [halo, glow],
    y: y - 3,
    yoyo: true,
    repeat: -1,
    duration: 500,
    ease: 'Stepped',
    easeParams: [2],
  });
  scene.tweens.add({
    targets: halo,
    alpha: 0.4,
    yoyo: true,
    repeat: -1,
    duration: 350,
    ease: 'Stepped',
    easeParams: [2],
  });
  // 光のつぶが、ときどき足もとから立ちのぼって消える
  const sparks = scene.time.addEvent({
    delay: 260,
    loop: true,
    callback: () => {
      const s = scene.add.image(x + rng.int(-9, 9), y + rng.int(-2, 5), 'fld.boss.spark').setDepth(y + 1);
      scene.tweens.add({
        targets: s,
        y: s.y - 16,
        alpha: 0,
        duration: 700,
        ease: 'Stepped',
        easeParams: [7],
        onComplete: () => s.destroy(),
      });
    },
  });
  return { parts: [aura, glow, halo, mark], sparks };
}

function createMonsterBody(scene: Phaser.Scene, x: number, y: number, monster: Monster) {
  const sprite = createMonsterSprite(scene, monster.id, x, y - 1, () =>
    ensureMonsterTexture(scene.textures, monster, monster.element, MONSTER_SIZE.boss, true),
  );
  const bounds = monsterFrameVisibleBounds(
    scene.textures,
    sprite.texture.key,
    sprite.frame.name,
    sprite.width,
    sprite.height,
  );
  const origin = monsterBodyOrigin(bounds, sprite.width, sprite.height);
  sprite.setOrigin(origin.x, origin.y).setScale(monsterImageScale(bounds.width, bounds.height, 24, 1));
  sprite.setDepth(y).setData(ENEMY_BILLBOARD_DATA_KEY, true).setData('fieldBossId', monster.id);
  return sprite;
}
