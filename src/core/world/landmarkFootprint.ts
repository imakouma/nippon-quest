import { elevationAt, projectedWorldY, type TerrainElevation } from './terrainElevation';

export function landmarkPlacementScale(properties?: readonly { name?: string; value?: unknown }[]): number {
  const scale = properties?.find((property) => property.name === 'placementScale')?.value;
  return typeof scale === 'number' && scale >= 0.5 && scale <= 1 ? scale : 1;
}

/** Match tile centers to the bottom tile of the sprite in projected screen space. */
export function landmarkBaseTiles(
  x: number,
  y: number,
  width: number,
  tileSize: number,
  terrain: TerrainElevation,
): number[] {
  const anchorColumn = Math.floor(x / tileSize);
  const left = Math.max(0, Math.min(anchorColumn, Math.ceil((x - width / 2) / tileSize - 0.5)));
  const right = Math.min(
    terrain.width,
    Math.max(anchorColumn + 1, Math.ceil((x + width / 2) / tileSize - 0.5)),
  );
  const tiles: number[] = [];
  for (let column = left; column < right; column++) {
    for (let row = Math.max(0, Math.floor(y / tileSize) - 1); row < terrain.height; row++) {
      const center = projectedWorldY((row + 0.5) * tileSize, elevationAt(terrain, column, row));
      if (center >= y - tileSize && center < y) tiles.push(row * terrain.width + column);
    }
  }
  return tiles;
}

/** Coastal objects can be examined from the closest dry tile instead of from the water. */
export function nearestLandmarkApproach(
  base: readonly number[],
  width: number,
  height: number,
  available: (tile: number) => boolean,
): { tile: number; distance: number } | undefined {
  for (let distance = 1; distance <= 8; distance++) {
    for (const anchor of base) {
      const x = anchor % width;
      const y = Math.floor(anchor / width);
      for (let row = Math.max(0, y - distance); row <= Math.min(height - 1, y + distance); row++) {
        for (let col = Math.max(0, x - distance); col <= Math.min(width - 1, x + distance); col++) {
          if (Math.max(Math.abs(col - x), Math.abs(row - y)) !== distance) continue;
          const tile = row * width + col;
          if (available(tile)) return { tile, distance };
        }
      }
    }
  }
}
