/** 素材の解像度とは独立して、戦闘の表示枠と縦横比を維持する。 */
export function monsterImageScale(width: number, height: number, size: number, scale: number): number {
  return (size * scale) / Math.max(width, height);
}

export interface PixelBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 3Dの姿勢を管理する透明なフレームでは、画像の余白を測らず全体を使う。 */
export function monsterPoseBounds({ width, height }: Pick<PixelBounds, 'width' | 'height'>): PixelBounds {
  return { x: 0, y: 0, width, height };
}

/** 設定身長を、透明余白ではなく身体そのものの高さへ対応させる。 */
export function monsterBodyImageScale(bounds: PixelBounds, targetBodyHeight: number): number {
  return targetBodyHeight / bounds.height;
}

/** 見えている身体の下中央を戦闘の足元へ固定する原点。 */
export function monsterBodyOrigin(
  bounds: PixelBounds,
  frameWidth: number,
  frameHeight: number,
): { x: number; y: number } {
  return {
    x: (bounds.x + bounds.width / 2) / frameWidth,
    y: (bounds.y + bounds.height) / frameHeight,
  };
}
