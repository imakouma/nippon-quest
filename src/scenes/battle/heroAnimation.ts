import type Phaser from 'phaser';
import { addPoseTexture } from '../../rendering/sheet';
import { HERO_DETAIL_W, HERO_DETAIL_H } from '../../rendering/heroHighDetail';
import type { HeroBattleAnimation, HeroBattlePose } from '../../rendering/characters';

type BattleImage = Phaser.GameObjects.Image;
const POSE = 'heroBattlePose';

export function prepareHeroBattleTexture(textures: Phaser.Textures.TextureManager): string {
  const key = 'char.hero.battle.pose';
  addPoseTexture(textures, key, HERO_DETAIL_W, HERO_DETAIL_H);
  return key;
}

/** The hidden Phaser camera needs only a position and bounds for movement and popups. */
export function createHeroBattleSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  textureKey: string,
): BattleImage {
  const anchor = scene.add.image(x, y, textureKey);
  playHeroBattleAnimation(anchor, 'idle');
  return anchor;
}

export function heroBattlePose(anchor: BattleImage): HeroBattlePose {
  return anchor.getData(POSE);
}

export function playHeroBattleAnimation(anchor: BattleImage, state: HeroBattleAnimation): void {
  if (heroBattlePose(anchor)?.state !== state) anchor.setData(POSE, { state, since: performance.now() });
}
