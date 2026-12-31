export const shouldRenderTerrainProp = (x: number, y: number, blocked: boolean): boolean =>
  blocked || (x + y) % 2 === 0;

export const appleTreeFrame = (x: number, y: number): number =>
  ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 8) % 4;

export const PLAYER_BILLBOARD_DATA_KEY = 'nq.playerBillboard';
export const ENEMY_BILLBOARD_DATA_KEY = 'nq.enemyBillboard';
