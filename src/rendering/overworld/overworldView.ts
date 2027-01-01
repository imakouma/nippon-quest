import { ROAD_TILE, STAIRS_TILE } from '../../core/world/ground';

export const isPath = (tile: number) => tile === ROAD_TILE || tile === STAIRS_TILE;

/** 3Dの道と階段の接続（北1・東2・南4・西8）。地図の端では外側まで道が続く。 */
export function roadConnections(
  background: readonly number[],
  width: number,
  height: number,
  index: number,
): number {
  if (!isPath(background[index]!)) return 0;
  const x = index % width;
  return (
    (index < width || isPath(background[index - width]!) ? 1 : 0) |
    (x === width - 1 || isPath(background[index + 1]!) ? 2 : 0) |
    (index >= width * (height - 1) || isPath(background[index + width]!) ? 4 : 0) |
    (x === 0 || isPath(background[index - 1]!) ? 8 : 0)
  );
}
