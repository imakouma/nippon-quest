import type Phaser from 'phaser';
import { existingAssetUrl } from '../../rendering/assetCatalog';
import { addImage } from '../../rendering/sheet';
import { monsterRearArt } from '../../rendering/monsterRearArt';
import { monsterAnimationSpec } from '../../rendering/monsterAnimation';

type BattleImage = Phaser.GameObjects.Image;

/** たおれた仲間モンスターの透明度。半透明ではなく 0（完全に見えない）にする。 */
export const FAINTED_MONSTER_ALPHA = 0;

/** 仲間モンスターの表示透明度：生きていれば 1、たおれていれば完全に見えない。 */
export function monsterHpAlpha(hp: number): number {
  return hp > 0 ? 1 : FAINTED_MONSTER_ALPHA;
}

export function preloadMonsterAnimation(
  scene: Phaser.Scene,
  id: string,
  xhrSettings?: Phaser.Types.Loader.XHRSettingsObject,
): string | undefined {
  const spec = monsterAnimationSpec(id);
  const url = spec && existingAssetUrl(spec.path);
  if (!spec || !url || scene.textures.exists(spec.key)) return;
  scene.load.spritesheet(
    spec.key,
    url,
    {
      frameWidth: spec.frameWidth,
      frameHeight: spec.frameHeight,
    },
    xhrSettings,
  );
  return spec.key;
}

/** Imageと同じ描画面を持つSpriteへ、制作済みのキャラだけ切り替える。hp を渡すと その HP の見た目（たおれた仲間は見えない）で作る。 */
export function createMonsterSprite(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  staticTexture: () => string,
  hp?: number,
): BattleImage {
  const spec = monsterAnimationSpec(id);
  if (!spec || !scene.textures.exists(spec.key)) {
    const image = scene.add.image(x, y, staticTexture());
    if (hp !== undefined) image.setAlpha(monsterHpAlpha(hp));
    return image;
  }
  const idle = `${spec.key}.idle`;
  const attack = `${spec.key}.attack`;
  if (!scene.anims.exists(idle)) {
    scene.anims.create({
      key: idle,
      frames: spec.idle.map((frame) => ({ key: spec.key, frame })),
      frameRate: 5,
      repeat: -1,
      repeatDelay: 1200,
    });
    scene.anims.create({
      key: attack,
      frames: spec.attack.map((frame) => ({ key: spec.key, frame })),
      frameRate: 10,
    });
  }
  const sprite = scene.add.sprite(x, y, spec.key, 0);
  sprite.setData('monsterIdle', idle);
  sprite.setData('monsterAttack', attack);
  sprite.on('animationcomplete', (animation: Phaser.Animations.Animation) => {
    if (animation.key === attack && sprite.active && sprite.alpha > 0.35) sprite.play(idle);
  });
  sprite.play(idle);
  if (hp !== undefined) sprite.setAlpha(monsterHpAlpha(hp));
  return sprite;
}

export function createRearMonsterSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  sourceKey: string,
  hp?: number,
): BattleImage {
  const key = `${sourceKey}.battle-rear`;
  if (!scene.textures.exists(key)) {
    const frame = scene.textures.getFrame(sourceKey);
    const image = frame?.source.image;
    if (frame && (image instanceof HTMLImageElement || image instanceof HTMLCanvasElement)) {
      addImage(scene.textures, key, () => monsterRearArt(image, frame.width, frame.height));
    }
  }
  return scene.add
    .image(x, y, scene.textures.exists(key) ? key : sourceKey)
    .setAlpha(monsterHpAlpha(hp ?? 1));
}

export function playMonsterIdle(sprite: BattleImage): boolean {
  const key = sprite.getData('monsterIdle') as string | undefined;
  if (!key || !('anims' in sprite)) return false;
  (sprite as Phaser.GameObjects.Sprite).play(key, true);
  return true;
}

export function startMonsterIdle(scene: Phaser.Scene, sprite: BattleImage): void {
  if (playMonsterIdle(sprite)) return;
  scene.tweens.add({
    targets: sprite,
    scaleY: sprite.scaleY * 0.95,
    duration: 460,
    yoyo: true,
    repeat: -1,
    ease: 'Stepped',
    easeParams: [1],
  });
}

export function playMonsterAttack(sprite: BattleImage): void {
  const key = sprite.getData('monsterAttack') as string | undefined;
  if (key && 'anims' in sprite) (sprite as Phaser.GameObjects.Sprite).play(key);
}

export function stopMonsterAnimation(sprite: BattleImage): void {
  if ('anims' in sprite) (sprite as Phaser.GameObjects.Sprite).anims.stop();
}

export function useStaticMonsterTexture(sprite: BattleImage, key: string): void {
  stopMonsterAnimation(sprite);
  sprite.data?.remove(['monsterIdle', 'monsterAttack']);
  sprite.setTexture(key);
}
