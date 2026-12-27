export const walkTowns = ['hokkaido', 'aomori', 'iwate', 'akita', 'miyagi', 'yamagata', 'fukushima'] as const;
export type TownId = (typeof walkTowns)[number];
export function isWalkTown(id: string | null): id is TownId {
  return walkTowns.some((t) => t === id);
}
export function townRoute(id: TownId) {
  return '?town=' + (id === 'aomori' ? 'apple' : id);
}
export function townFromQuery(query: URLSearchParams) {
  const value = query.get('town');
  return value === 'apple' ? 'aomori' : isWalkTown(value) ? value : undefined;
}
