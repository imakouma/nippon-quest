/** フィールドの3D入口と、移動・進行判定用のPhaserオブジェクトを結ぶキー。 */
import type Phaser from 'phaser';
import { addPoseTexture } from '../sheet';

export const INTER_PREFECTURE_ICON_SIZE = 16;

export interface InterPrefectureIconSource {
  infrastructure: 'landBorder' | 'bridge' | 'tunnel' | 'seaRoute';
  travelMode: 'walk' | 'bicycle' | 'roadVehicle' | 'rail' | 'ferry';
  placeId?: string;
}

export type InterPrefectureIconKind = 'gate' | 'bridge' | 'tunnel' | 'rail' | 'ferry';
export type InterPrefectureIconTextureKey =
  | `fld.interpref.${InterPrefectureIconKind}.${'open' | 'closed'}`
  | `fld.station.shin-aomori.${'open' | 'closed'}`;

/** 県間リンクを、フィールドで見分ける入口テクスチャへ決定論的に対応させる。 */
export function interPrefectureIconKey(
  link: InterPrefectureIconSource,
  open: boolean,
): InterPrefectureIconTextureKey {
  if (link.placeId === 'shin-aomori-station') return `fld.station.shin-aomori.${open ? 'open' : 'closed'}`;
  const kind: InterPrefectureIconKind =
    link.travelMode === 'rail'
      ? 'rail'
      : link.travelMode === 'ferry' || link.infrastructure === 'seaRoute'
        ? 'ferry'
        : link.infrastructure === 'bridge'
          ? 'bridge'
          : link.infrastructure === 'tunnel'
            ? 'tunnel'
            : 'gate';
  return `fld.interpref.${kind}.${open ? 'open' : 'closed'}`;
}

/** 県フィールドの町は、1マスの入口を保ったまま見た目だけ2×2マス相当にする。 */
export const entranceIconScale = (target: string, configured?: unknown): number => {
  const scale = Number(configured ?? (target.endsWith('-town') ? 2 : 1));
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
};

/** 町の入口マスでは主人公が建物の手前に立つ。 */
export const entranceIconDepth = (icon: string, tileY: number, tileSize: number): number =>
  tileY * tileSize + (icon === 'fld.icon.town' ? tileSize / 2 - 1 : 0);

/** 描画は3D側に任せ、位置や当たり判定は元の寸法を使う。 */
export function buildEntranceIcons({ textures }: Phaser.Scene): void {
  addPoseTexture(textures, 'fld.icon.town', 32, 32);
  addPoseTexture(textures, 'fld.ship', 32, 24);
  for (const key of ['fld.icon.cave', 'fld.icon.castle', 'fld.icon.port', 'fld.pier.h', 'fld.pier.v']) {
    addPoseTexture(textures, key, 16, 16);
  }
  const size = INTER_PREFECTURE_ICON_SIZE;
  for (const state of ['open', 'closed']) {
    addPoseTexture(textures, `fld.station.shin-aomori.${state}`, 64, 32);
    addPoseTexture(textures, `fld.gate.${state}`, 16, 16);
    for (const kind of ['gate', 'bridge', 'tunnel', 'rail', 'ferry']) {
      addPoseTexture(textures, `fld.interpref.${kind}.${state}`, size, size);
    }
  }
}
