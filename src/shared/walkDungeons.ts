// Only regular dungeons with a matching scene. Never match secret maps by prefecture alone.
export const walkDungeons = [
  'hokkaido',
  'aomori',
  'iwate',
  'akita',
  'miyagi',
  'yamagata',
  'fukushima',
  'ibaraki',
  'tochigi',
  'gunma',
  'saitama',
  'chiba',
  'tokyo',
  'kanagawa',
] as const;
export type DungeonId = (typeof walkDungeons)[number];

export function isWalkDungeon(value: unknown): value is DungeonId {
  return walkDungeons.some((id) => id === value);
}
