// Keep the existing costume assignments for the 3D town models.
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

export function townNpcSpriteId(role: string, placementKey: string): number {
  const service = roleSprites.get(role);
  if (service !== undefined) return service;

  let hash = 0;
  for (const character of placementKey) hash = (Math.imul(hash, 31) + character.codePointAt(0)!) | 0;
  return residentSprites[(hash >>> 0) % residentSprites.length]!;
}
