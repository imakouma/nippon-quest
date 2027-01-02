import type Phaser from 'phaser';
import { addPoseTexture } from '../../rendering/sheet';

type BattleImage = Phaser.GameObjects.Image;

/** たおれた仲間モンスターの透明度。半透明ではなく 0（完全に見えない）にする。 */
export const FAINTED_MONSTER_ALPHA = 0;

/** 仲間モンスターの表示透明度：生きていれば 1、たおれていれば完全に見えない。 */
export function monsterHpAlpha(hp: number): number {
  return hp > 0 ? 1 : FAINTED_MONSTER_ALPHA;
}

// 動作は3Dステージが描画する。Phaser側には移動・ポップアップ用の基準位置と従来の寸法だけを残す。
export function createMonsterAnchor(
  scene: Phaser.Scene,
  x: number,
  y: number,
  partnerKey?: string,
  hp = 1,
): BattleImage {
  const key = partnerKey ? `${partnerKey}.battle-rear` : 'mon.battle.pose';
  const size = partnerKey ? 32 : 128;
  addPoseTexture(scene.textures, key, size, size);
  return scene.add.image(x, y, key).setAlpha(monsterHpAlpha(hp));
}
