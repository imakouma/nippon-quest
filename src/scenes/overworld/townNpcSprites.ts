import type Phaser from 'phaser';

export const TOWN_NPC_FRAME = 96;
export const TOWN_NPC_SCALE = 1 / 4;
// The generated sheets place the soles at row 95, six world pixels below the tile center.
export const TOWN_NPC_ORIGIN_Y = (95 - 6 / TOWN_NPC_SCALE) / TOWN_NPC_FRAME;

const roleSprites = new Map([
  ['shop', 3],
  ['inn', 5],
  ['smith', 8],
  ['board', 9],
  ['dex', 13],
  ['arena', 19],
  ['ferry', 7],
  ['barber', 20],
  ['review-exchange', 10],
]);
const residentSprites = [1, 2, 4, 6, 11, 12, 14, 15, 16, 17, 18] as const;

export function townNpcTexture(id: number): string {
  return `char.npc.town.${String(id).padStart(2, '0')}`;
}

export function townNpcSpriteId(role: string, placementKey: string): number {
  const service = roleSprites.get(role);
  if (service !== undefined) return service;

  let hash = 0;
  for (const character of placementKey) hash = (Math.imul(hash, 31) + character.codePointAt(0)!) | 0;
  return residentSprites[(hash >>> 0) % residentSprites.length]!;
}

export function queueTownNpcSprites(
  scene: Phaser.Scene,
  town: boolean,
  xhrSettings?: Phaser.Types.Loader.XHRSettingsObject,
): void {
  const ids = town ? [...roleSprites.values(), ...residentSprites] : [townNpcSpriteId('ferry', '')];
  for (const id of ids) {
    const key = townNpcTexture(id);
    if (scene.textures.exists(key)) continue;
    const file = String(id).padStart(2, '0');
    scene.load.spritesheet(
      key,
      `${import.meta.env.BASE_URL}assets/sprites/characters/town-npcs/${file}.png`,
      {
        frameWidth: TOWN_NPC_FRAME,
        frameHeight: TOWN_NPC_FRAME,
      },
      xhrSettings,
    );
  }
}
