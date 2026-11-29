import type Phaser from 'phaser';
import { NQ } from '../../rendering/palette';
import { addImage } from '../../rendering/sheet';
import { t } from '../../ui/i18n';
import { PIXEL_FONT } from '../../ui/fonts';

/** 町の交換係を、通路の手前から分かる小さな売り場にする。 */
export function addReviewExchangeStall(scene: Phaser.Scene, tileX: number, tileY: number): void {
  const key = 'npc.review-exchange.stall';
  if (!scene.textures.exists(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 53;
    const ctx = canvas.getContext('2d')!;
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    // 木の柱と、町の他の店と同じ布屋根。カードのしるしで交換所と分ける。
    rect(NQ.ink, 2, 8, 44, 45);
    rect(NQ.brown, 4, 10, 4, 41);
    rect(NQ.brown, 40, 10, 4, 41);
    rect(NQ.cream, 8, 13, 32, 38);
    rect(NQ.ink, 0, 0, 48, 14);
    rect(NQ.azure, 1, 1, 46, 11);
    for (let x = 2; x < 46; x += 10) rect(NQ.paper, x, 1, 5, 11);
    rect(NQ.ink, 16, 1, 16, 12);
    rect(NQ.paper, 17, 2, 14, 10);
    rect(NQ.red, 21, 4, 6, 6);
    rect(NQ.paper, 23, 6, 2, 2);
    addImage(scene.textures, key, canvas);
  }
  const x = tileX * 16 + 8;
  const y = tileY * 16 + 8;
  scene.add
    .image(x, y + 12, key)
    .setOrigin(0.5, 1)
    .setDepth(y - 1);
  const counter = scene.add.graphics().setDepth(y + 1);
  counter.fillStyle(0x1a1428).fillRect(x - 23, y + 4, 46, 9);
  counter.fillStyle(parseInt(NQ.brown.slice(1), 16)).fillRect(x - 22, y + 5, 44, 7);
  counter.fillStyle(0xffd23f).fillRect(x - 22, y + 5, 44, 2);
  scene.add
    .text(x, y - 36, t('field.reviewExchangeSign'), {
      fontFamily: PIXEL_FONT,
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#1a1428',
      padding: { x: 3, y: 1 },
    })
    .setOrigin(0.5, 1)
    .setDepth(y + 2);
}
