import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Element, Monster } from '../../core/content/schemas';
import { MONSTER_SIZE, monsterArt } from '../../rendering/battle/pixelArt';
import { toCanvas } from '../../rendering/grid';
import { itemIconGrid } from '../../rendering/itemIcons';
import { motifArtGrid } from '../../rendering/motifArt';
import { addImage } from '../../rendering/sheet';
import { monsterDisplaySize } from '../../rendering/menuArt';
import { visiblePixelBounds, type PixelBounds } from '../../rendering/monsterImageScale';
import { designedMonsterArt } from '../../rendering/monsters';
import type { BattleLayout } from './layout';
import { createMonsterSprite } from './monsterAnimation';
import type { MotifFx } from './motions';

/** 地方ボス 56 / 中ボス 40 / 県ボス 48 / 通常 32。 */
export function monsterStageSize(def: Monster, content: ContentIndex, isBoss: boolean): number {
  const size = monsterDisplaySize(def, content);
  return size === MONSTER_SIZE.normal && isBoss ? MONSTER_SIZE.boss : size;
}

const BODY_HEIGHT_COMPRESSION_EXPONENT = 0.55;

/** 100cmを従来の通常敵相当とし、大型ほど少し強く反映しながら安全領域へ収める。 */
export function monsterBodyTargetHeight(heightCm: number, layout: BattleLayout): number {
  const compressed = layout.enemy.referenceBodyHeight * (heightCm / 100) ** BODY_HEIGHT_COMPRESSION_EXPONENT;
  return Math.max(layout.enemy.minBodyHeight, Math.min(layout.enemy.maxBodyHeight, compressed));
}

/** 大型の敵だけ足元を下げ、身体上端がHUDの安全ラインを越えないようにする。 */
export function monsterBodyGroundY(targetBodyHeight: number, layout: BattleLayout): number {
  return Math.max(layout.enemy.y, layout.enemy.minBodyTop + targetBodyHeight);
}

const boundsCache = new WeakMap<Phaser.Textures.TextureManager, Map<string, PixelBounds>>();

/** ニュートラルフレームを一度だけ走査し、透明余白を除いた身体領域を返す。 */
export function monsterFrameVisibleBounds(
  textures: Phaser.Textures.TextureManager,
  key: string,
  frame: string | number,
  width: number,
  height: number,
): PixelBounds {
  let cache = boundsCache.get(textures);
  if (!cache) {
    cache = new Map();
    boundsCache.set(textures, cache);
  }
  const cacheKey = `${key}:${String(frame)}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  const textureFrame = textures.getFrame(key, frame);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let pixels: Uint8ClampedArray | undefined;
  const image = textureFrame?.source.image;
  if (textureFrame && image && !(image instanceof Uint8Array) && context) {
    try {
      context.drawImage(
        image,
        textureFrame.cutX,
        textureFrame.cutY,
        textureFrame.cutWidth,
        textureFrame.cutHeight,
        textureFrame.x,
        textureFrame.y,
        textureFrame.cutWidth,
        textureFrame.cutHeight,
      );
      pixels = context.getImageData(0, 0, width, height).data;
    } catch {
      // 読み取れない特殊なテクスチャは従来の Phaser 経路へ戻す。
    }
  }
  const bounds = visiblePixelBounds(width, height, (x, y) =>
    pixels ? pixels[(y * width + x) * 4 + 3]! : textures.getPixelAlpha(x, y, key, frame),
  );
  cache.set(cacheKey, bounds);
  return bounds;
}

/** 完成 PNG が無いときだけ、既存の手描き絵または属性絵を登録する。 */
export function ensureMonsterTexture(
  textures: Phaser.Textures.TextureManager,
  def: Monster,
  element: Element,
  size: number,
  boss: boolean,
  suffix = '',
): string {
  const key = `${def.spriteKey}${suffix}`;
  if (!textures.exists(key))
    textures.addCanvas(
      key,
      designedMonsterArt(def.id, suffix) ?? monsterArt(`${def.id}${suffix}`, { element, size, boss }),
    );
  return key;
}

export function createStageEnemy(
  scene: Phaser.Scene,
  def: Monster,
  { element, phaseIndex }: { element: Element; phaseIndex: number },
  size: number,
  isBoss: boolean,
  x: number,
  y: number,
): Phaser.GameObjects.Image {
  const phaseSuffix = phaseIndex < 0 ? '' : `.p${phaseIndex}`;
  const key = ensureMonsterTexture(scene.textures, def, element, size, isBoss, phaseSuffix);
  // The original animation sheet would override the saved phase texture.
  const sprite = phaseSuffix ? scene.add.image(x, y, key) : createMonsterSprite(scene, def.id, x, y, key);
  return sprite.setDepth(10);
}

/** モンスターの名産・名所を、必殺技の投射と着弾に使う。 */
export function monsterMotifFx(
  textures: Phaser.Textures.TextureManager,
  content: ContentIndex,
  def: Monster,
): MotifFx | null {
  const motif = content.areas.get(def.area)?.motifs.find((m) => m.id === def.motifId);
  if (!motif) return null;
  const tag = `${def.area}-${def.motifId}`;
  const item = content.items.get(tag);
  const iconKey = `bt.motif.icon.${tag}`;
  const bigKey = `bt.motif.big.${tag}`;
  if (item) addImage(textures, iconKey, toCanvas(itemIconGrid(item)));
  const scene = motifArtGrid(def.area, motif);
  if (scene) addImage(textures, bigKey, toCanvas(scene));
  const icon = item ? iconKey : scene ? bigKey : null;
  const big = scene ? bigKey : icon;
  if (!icon || !big) return null;
  return { icon, big, iconScale: item ? 1 : 0.5, bigScale: scene ? 1 : 2 };
}
