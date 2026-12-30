import type Phaser from 'phaser';

type CanvasSource = HTMLCanvasElement | (() => HTMLCanvasElement);

/** 完成済み Canvas は画素編集用の CanvasTexture を作らず、そのまま登録する。 */
function addStaticCanvas(textures: Phaser.Textures.TextureManager, key: string, canvas: HTMLCanvasElement) {
  const texture = textures.create(key, canvas);
  if (!texture) return null;
  texture.add('__BASE', 0, 0, 0, canvas.width, canvas.height);
  textures.emit('addtexture', key, texture);
  textures.emit(`addtexture-${key}`, texture);
  return texture;
}

/**
 * Canvas を Phaser のスプライトシートとして登録する（コマ番号 0,1,2… を左上から右へ、行ごとに振る）。
 * 本番の PNG を同じキーで先に読み込んでいれば、そちらを優先して何もしない。
 */
export function addSheet(
  textures: Phaser.Textures.TextureManager,
  key: string,
  source: CanvasSource,
  fw: number,
  fh: number,
): void {
  if (textures.exists(key)) return;
  const canvas = typeof source === 'function' ? source() : source;
  const tex = addStaticCanvas(textures, key, canvas);
  if (!tex) return;
  const cols = Math.floor(canvas.width / fw);
  const rows = Math.floor(canvas.height / fh);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) tex.add(r * cols + c, 0, c * fw, r * fh, fw, fh);
}

/** 1 枚絵のテクスチャ（同じキーがあれば何もしない） */
export function addImage(textures: Phaser.Textures.TextureManager, key: string, source: CanvasSource): void {
  if (textures.exists(key)) return;
  addStaticCanvas(textures, key, typeof source === 'function' ? source() : source);
}

/** Phaser は位置・向き・動作の時間だけを管理する。描画は3D側に任せ、全コマで透明な領域を共有する。 */
export function addPoseTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  width: number,
  height: number,
  count = 1,
): void {
  if (textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = addStaticCanvas(textures, key, canvas);
  if (!texture) return;
  for (let i = 0; i < count; i++) texture.add(i, 0, 0, 0, width, height);
}
