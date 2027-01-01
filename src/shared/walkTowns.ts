export const walkTowns = [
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
export type TownId = (typeof walkTowns)[number];
export function isWalkTown(id: string | null): id is TownId {
  return walkTowns.some((t) => t === id);
}
export function usesWalkInDoors(
  id: TownId | undefined,
): id is 'iwate' | 'miyagi' | 'akita' | 'yamagata' | 'fukushima' {
  return id === 'iwate' || id === 'miyagi' || id === 'akita' || id === 'yamagata' || id === 'fukushima';
}
export function townRoute(id: TownId) {
  return '?town=' + (id === 'aomori' ? 'apple' : id);
}
export function townFromMap(key: string) {
  const id = key.endsWith('-town') ? key.slice(0, -5) : null;
  return isWalkTown(id) ? id : undefined;
}
export function townFromQuery(query: URLSearchParams) {
  const value = query.get('town');
  return value === 'apple' ? 'aomori' : isWalkTown(value) ? value : undefined;
}
