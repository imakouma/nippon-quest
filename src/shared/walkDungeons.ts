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
  'niigata',
  'toyama',
  'ishikawa',
  'fukui',
  'yamanashi',
  'nagano',
  'gifu',
  'shizuoka',
  'aichi',
  'mie',
  'shiga',
  'kyoto',
  'osaka',
  'hyogo',
  'nara',
  'wakayama',
  'tottori',
  'shimane',
  'okayama',
  'hiroshima',
  'yamaguchi',
  'tokushima',
  'kagawa',
  'ehime',
  'kochi',
  'fukuoka',
  'saga',
  'nagasaki',
  'kumamoto',
  'oita',
  'miyazaki',
  'kagoshima',
  'okinawa',
] as const;
export type DungeonId = (typeof walkDungeons)[number];

export function isWalkDungeon(value: unknown): value is DungeonId {
  return walkDungeons.some((id) => id === value);
}

export interface DungeonRoute {
  id: DungeonId;
  secret: boolean;
}

// The walk preview keeps its short regular URLs. A saved map always uses the full key.
export function dungeonFromQuery(value: string | null): DungeonRoute | undefined {
  if (isWalkDungeon(value)) return { id: value, secret: false };
  if (!value?.endsWith('-secret')) return;
  const id = value.slice(0, -7);
  if (isWalkDungeon(id)) return { id, secret: true };
}

export function dungeonFromMap(key: string) {
  if (key.endsWith('-secret')) return dungeonFromQuery(key);
  const id = key.endsWith('-dungeon') ? key.slice(0, -8) : null;
  return isWalkDungeon(id) ? { id, secret: false } : undefined;
}
