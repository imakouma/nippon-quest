import type Phaser from 'phaser';
import { HERO_DETAIL } from '../../rendering/heroHighDetail';
import { HERO_FEET_ORIGIN_Y, walkFrame, type Dir } from '../../rendering/characters';
import { FieldPartner } from './fieldPartner';
import { PlayerLocomotionController } from './playerLocomotionController';

/** フィールドの主人公と移動表示を作る。 */
export function createHeroActor(
  scene: Phaser.Scene,
  tile: [number, number],
  texture: string,
  facing: Dir,
  terrain: {
    elevation(x: number, y: number): number;
    passable(x: number, y: number, heroX: number, heroY: number): boolean;
  },
) {
  const x = tile[0] * 16 + 8;
  const y = tile[1] * 16 + 8;
  const player = scene.add
    .sprite(x, y, texture, walkFrame(facing, 1))
    .setOrigin(0.5, HERO_FEET_ORIGIN_Y)
    .setScale(1.125 / HERO_DETAIL);
  player.setDepth(y);
  const locomotion = new PlayerLocomotionController(
    player,
    16,
    facing,
    { x: tile[0], y: tile[1] },
    texture,
    terrain.elevation,
  );
  const partner = new FieldPartner(scene, player, locomotion, 16, terrain);
  return { player, locomotion, partner };
}
