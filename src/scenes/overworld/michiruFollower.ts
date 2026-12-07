import { MICHIRU_SCALE } from '../../rendering/michiruDetail';
import type Phaser from 'phaser';
import { FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import { walkFrame, type Dir } from '../../rendering/characters';

/** 主人公のそばを飛ぶミチルを生成し、案内を開く入力だけを接続する。 */
export function createMichiruFollower(
  scene: Phaser.Scene,
  player: Phaser.GameObjects.Sprite,
  onOpen: () => void,
): Phaser.GameObjects.Sprite {
  const michiru = scene.add
    .sprite(player.x - 12, player.y - 14, 'fld.michiru')
    .setScale(MICHIRU_SCALE)
    .setInteractive({ useHandCursor: true });
  michiru.on(
    'pointerdown',
    (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      if (!pointer.leftButtonDown()) return;
      event.stopPropagation();
      onOpen();
    },
  );
  return michiru;
}

/** 毎フレーム、ミチルを主人公の顔の反対側へ滑らかに追従させる。 */
export function positionMichiruFollower(
  michiru: Phaser.GameObjects.Sprite,
  player: Phaser.GameObjects.Sprite,
  facing: Dir,
  time: number,
  delta: number,
): void {
  const side = facing === 'left' ? 12 : -12;
  const targetX = player.x + side;
  const targetY = player.y - 14 + Math.sin(time / 180) * 2;
  const dx = targetX - michiru.x;
  const dy = targetY - michiru.y;
  const distance = Math.hypot(dx, dy);
  const amount = distance ? Math.min(1 - Math.exp(-delta / 100), (delta * 0.13) / distance) : 1;
  michiru.setPosition(michiru.x + dx * amount, michiru.y + dy * amount);
  michiru.setData(FIELD_ELEVATION_DATA_KEY, player.getData(FIELD_ELEVATION_DATA_KEY));
  const wingFrame = Math.floor(time / 100) % 4;
  const frame = walkFrame(facing, wingFrame === 3 ? 1 : (wingFrame as 0 | 1 | 2));
  if (Number(michiru.frame.name) !== frame) michiru.setFrame(frame);
  const depth = player.y + 1;
  if (michiru.depth !== depth) michiru.setDepth(depth);
}
