import type Phaser from 'phaser';
import { MICHIRU_FRAME_SIZE } from '../michiruDetail';
import { addPoseTexture } from '../sheet';

/** 通行・位置判定用の透明な領域は、マップ原図と同じ8列×40行を保つ。 */
const TILESET_WIDTH = 8 * 16;
const TILESET_HEIGHT = 40 * 16;

// 非表示のPhaser面では、タイル番号と3D側が参照する座標・状態だけを保持する。
export function buildFieldTextures(scene: Phaser.Scene): void {
  const tx = scene.textures;
  addPoseTexture(tx, 'overworld-tiles', TILESET_WIDTH, TILESET_HEIGHT);
  for (const key of [
    'fld.sign',
    'fld.sign.todo',
    'fld.sign.done',
    'fld.chest',
    'fld.chest.open',
    'fld.gate',
    'fld.gate.closed',
    'fld.gate.open',
    'fld.boss.q',
  ])
    addPoseTexture(tx, key, 16, 16);
  addPoseTexture(tx, 'fld.michiru', MICHIRU_FRAME_SIZE, MICHIRU_FRAME_SIZE);
}
