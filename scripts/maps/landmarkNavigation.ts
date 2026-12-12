import { canTraverseElevation, type TerrainElevation } from '../../src/core/world/terrainElevation';

export const FIELD_WATER_TILE = 3;

export function landmarkNavigation(
  terrain: TerrainElevation,
  collision: readonly number[],
  otherObstacles: ReadonlySet<number>,
) {
  const { width, height, tiles } = terrain;
  const edges = Array.from({ length: tiles.length }, (_, tile) => {
    if (collision[tile] !== 0 || otherObstacles.has(tile)) return [];
    const candidates = [
      tile % width > 0 ? tile - 1 : -1,
      tile % width < width - 1 ? tile + 1 : -1,
      tile >= width ? tile - width : -1,
      tile < (height - 1) * width ? tile + width : -1,
    ];
    return candidates.filter(
      (next) =>
        next >= 0 &&
        collision[next] === 0 &&
        !otherObstacles.has(next) &&
        canTraverseElevation(tiles[tile]!, tiles[next]!),
    );
  });
  const narrowPassages = new Set(
    edges.flatMap((neighbors, tile) => {
      if (neighbors.length !== 2) return [];
      return neighbors[1]! - neighbors[0]! === (neighbors[0] === tile - 1 ? 2 : 2 * width)
        ? [tile]
        : [];
    }),
  );

  const queue: number[] = [];
  const visited = new Uint32Array(tiles.length);
  let iteration = 0;
  const components = (blocked: ReadonlySet<number>, visit: (tilesInComponent: number[]) => boolean) => {
    iteration++;
    for (let tile = 0; tile < edges.length; tile++) {
      if (!edges[tile]!.length || blocked.has(tile) || visited[tile] === iteration) continue;
      queue.length = 0;
      queue.push(tile);
      visited[tile] = iteration;
      for (let cursor = 0; cursor < queue.length; cursor++) {
        for (const next of edges[queue[cursor]!]!) {
          if (visited[next] === iteration || blocked.has(next)) continue;
          visited[next] = iteration;
          queue.push(next);
        }
      }
      if (visit(queue)) return true;
    }
    return false;
  };

  const original = new Int32Array(tiles.length);
  components(new Set(), (connected) => {
    for (const tile of connected) original[tile] = connected[0]! + 1;
    return false;
  });
  return {
    narrowPassages,
    separatesLand(blocked: ReadonlySet<number>): boolean {
      const reached = new Set<number>();
      return components(blocked, ([first]) => {
        const group = original[first!]!;
        if (reached.has(group)) return true;
        reached.add(group);
        return false;
      });
    },
  };
}
