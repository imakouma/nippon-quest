import { BARBER_HAIR_COLORS, STARTER_HAIR_STYLE_COUNT } from '../shared/haruAppearance';
import { NQ } from './palette';

export const DIRS = ['down', 'left', 'right', 'up'] as const;
export type Dir = (typeof DIRS)[number];

/** 移動・足音に使うポーズ番号（col 0 = 右足、1 = 立ち、2 = 左足） */
export const walkFrame = (dir: Dir, col: 0 | 1 | 2): number => DIRS.indexOf(dir) * 3 + col;

export type HeroBattleAnimation = 'idle' | 'attack' | 'hurt' | 'knockout' | 'victory';
export interface HeroBattlePose {
  state: HeroBattleAnimation;
  since: number;
}

/** 主人公の見た目（NQ-48 の範囲で、明暗と色相が見分けやすい順）。 */
export const HERO_HAIR = [
  NQ.hairBrown,
  NQ.hairBlack,
  NQ.hairBlond,
  NQ.bark,
  NQ.tan,
  NQ.silver,
  NQ.berry,
  NQ.indigo,
] as const;
export const BARBER_HAIR = [...HERO_HAIR, ...BARBER_HAIR_COLORS] as const;
export const HERO_SKIN = [
  NQ.cream,
  NQ.skinLight,
  NQ.beige,
  NQ.sand,
  NQ.skinMid,
  NQ.tan,
  NQ.skinDark,
] as const;
export const HERO_CLOTH = [
  NQ.red,
  NQ.vermilion,
  NQ.orange,
  NQ.gold,
  NQ.leaf,
  NQ.teal,
  NQ.azure,
  NQ.navy,
  NQ.violet,
  NQ.berry,
] as const;
export const HERO_HAIR_STYLES = STARTER_HAIR_STYLE_COUNT;
export const HERO_EYE_STYLES = 3;

/** GameState.player.appearance */
export interface HeroAppearance {
  /** 表示時だけ合成する。セーブには部位別の装備を別に保持する。 */
  equipment?: HeroEquipment;
  hair: number;
  skin: number;
  cloth: number;
  hairStyle?: number;
  eyes?: number;
  eyeColor?: number;
  faceShape?: number;
  bodyType?: number;
}

/** GameState.player.equipment（部位 → どうぐの id） */
export type HeroEquipment = Readonly<Partial<Record<string, string | undefined>>>;

// 部位順を固定し、装備を着けた順番によらず同じモデルを再利用する。
export function equipmentKey({ head, chest, legs, feet, weapon }: HeroEquipment = {}) {
  const gear = [head, chest, legs, feet, weapon];
  return gear.some(Boolean) ? gear.join('|') : '';
}

export function heroLook(a: HeroAppearance) {
  const cloth = HERO_CLOTH[a.cloth] ?? NQ.red;
  return {
    hair: BARBER_HAIR[a.hair] ?? NQ.hairBrown,
    skin: HERO_SKIN[a.skin] ?? NQ.skinLight,
    top: cloth,
    hairStyle: a.hairStyle ?? 0,
    eyes: a.eyes ?? 0,
    eyeColor: a.eyeColor ?? 0,
    faceShape: a.faceShape ?? 0,
    bodyType: a.bodyType ?? 0,
  };
}

// Phaser の位置とポーズの同期に使う透明な領域。描画は3Dモデルが担当する。
export const HERO_W = 24;
export const HERO_H = 32;
export const HERO_FEET_ORIGIN_Y = 24 / HERO_H;

export const heroKey = (a: HeroAppearance, equipment: HeroEquipment = {}, battle = false): string => {
  const wear = equipmentKey(equipment);
  const body = a.bodyType ? `.body-${a.bodyType}` : '';
  return `char.hero.${a.hair}.${a.skin}.${a.cloth}.${a.hairStyle ?? 0}.${a.eyes ?? 0}.${a.eyeColor ?? 0}.${a.faceShape ?? 0}${body}${wear ? `.${wear}` : ''}${battle ? '.battle' : ''}`;
};
