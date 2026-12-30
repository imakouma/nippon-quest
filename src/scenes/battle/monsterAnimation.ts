import type Phaser from 'phaser';
import { addPoseTexture } from '../../rendering/sheet';

type BattleImage = Phaser.GameObjects.Image;

/** たおれた仲間モンスターの透明度。半透明ではなく 0（完全に見えない）にする。 */
export const FAINTED_MONSTER_ALPHA = 0;

/** 仲間モンスターの表示透明度：生きていれば 1、たおれていれば完全に見えない。 */
export function monsterHpAlpha(hp: number): number {
  return hp > 0 ? 1 : FAINTED_MONSTER_ALPHA;
}

// 3Dモデルの動作と戦闘進行を合わせるためのタイミング。画像・原画台帳には依存しない。
const idleFrames = [0, 1, 0, 3, 0, 2, 0];
const attackFrames = [4, 5, 6, 7, 0];

export function createMonsterSprite(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  hp?: number,
): BattleImage {
  const key = `mon.animation.${id}.v1`;
  addPoseTexture(scene.textures, key, 128, 128, 8);
  const idle = `${key}.idle`;
  const attack = `${key}.attack`;
  if (!scene.anims.exists(idle)) {
    scene.anims.create({
      key: idle,
      frames: idleFrames.map((frame) => ({ key, frame })),
      frameRate: 5,
      repeat: -1,
      repeatDelay: 1200,
    });
    scene.anims.create({
      key: attack,
      frames: attackFrames.map((frame) => ({ key, frame })),
      frameRate: 10,
    });
  }
  const sprite = scene.add.sprite(x, y, key, 0);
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
  addPoseTexture(scene.textures, key, 32, 32);
  return scene.add.image(x, y, key).setAlpha(monsterHpAlpha(hp ?? 1));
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
