/** 戦闘の演出と位置合わせ。キャラクターの姿は3Dモデルで表示する。 */
import type { Element } from '../../core/content/schemas';

/** 属性の代表色（閃光と姿勢の色付け用） */
export const ELEMENT_FX: Record<Element, number> = {
  hino: 0xff9e5e,
  mizu: 0x80c6ff,
  mori: 0x8fe36f,
  tsuchi: 0xe2b27a,
  denki: 0xffdf62,
  esper: 0xd38cf2,
  kaze: 0xa4f0e2,
  hikari: 0xfff3a3,
  yami: 0xa28be6,
  none: 0xffffff,
};

/** モンスターのキャンバスの大きさ（ドット） */
export const MONSTER_SIZE = { normal: 32, midBoss: 40, boss: 48, islandBoss: 56 } as const;

/** field は くさはら。forest〜farm は フィールドの 地面（src/core/world/ground.ts）ごとの 背景 */
export type BackdropKind = 'field' | 'dungeon' | 'boss' | 'forest' | 'mountain' | 'beach' | 'shore' | 'farm';
export const BACKDROP_SCALE = 4;
