/** 戦闘の演出と位置合わせ。キャラクターの姿は3Dモデルで表示する。 */
/** モンスターのキャンバスの大きさ（ドット） */
export const MONSTER_SIZE = { normal: 32, midBoss: 40, boss: 48, islandBoss: 56 } as const;

/** field は くさはら。forest〜farm は フィールドの 地面（src/core/world/ground.ts）ごとの 背景 */
export type BackdropKind = 'field' | 'dungeon' | 'boss' | 'forest' | 'mountain' | 'beach' | 'shore' | 'farm';
export const BACKDROP_SCALE = 4;
