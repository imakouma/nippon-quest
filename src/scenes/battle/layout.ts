import { BACKDROP_SCALE } from '../../rendering/battle/pixelArt';

export const BATTLE_SCALE = BACKDROP_SCALE;
export type BattlePresentation = 'side' | 'depth';

export interface BattleLayout {
  enemy: {
    x: number;
    y: number;
    scaleStep: number;
    referenceBodyHeight: number;
    minBodyHeight: number;
    maxBodyHeight: number;
    minBodyTop: number;
  };
  hero: { x: number; y: number; scale: number };
  partner: { x: number; y: number; scale: number };
}

/** Phaserの進行とエフェクトの基準座標。表示は3Dステージに投影する。 */
const DEPTH_LAYOUT: BattleLayout = {
  enemy: {
    x: 300,
    y: 286,
    scaleStep: -1,
    referenceBodyHeight: 96,
    minBodyHeight: 60,
    maxBodyHeight: 250,
    minBodyTop: 140,
  },
  hero: { x: 676, y: 432, scale: BATTLE_SCALE + 1 },
  partner: { x: 828, y: 374, scale: BATTLE_SCALE + 1 },
};

export function battleLayout(): BattleLayout {
  return DEPTH_LAYOUT;
}
export const READY_STEP = 24;
export const OFF_RIGHT = 1080;

export const LOG_BASE_MS = 350;
export const LOG_CHAR_MS = 30;
export const LOG_MAX_MS = 1300;
