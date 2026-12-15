import {
  canTraverseElevation,
  ELEVATION_UNIT_PX,
  elevationAt,
  type TerrainElevation,
} from '../../core/world/terrainElevation';
import type { Field3dCamera, Field3dPoint } from './field3dProjection';

export interface TerrainBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TerrainTopTriangle {
  tileId: number;
  vertices: [Field3dPoint, Field3dPoint, Field3dPoint];
}

export interface TerrainFaceTriangle {
  side: 'south' | 'east' | 'west';
  band: 'single' | 'top' | 'middle' | 'bottom';
  tileId?: number;
  vertices: [Field3dPoint, Field3dPoint, Field3dPoint];
}

export interface TerrainGeometry {
  tops: TerrainTopTriangle[];
  faces: TerrainFaceTriangle[];
  rims: Array<[Field3dPoint, Field3dPoint]>;
}

/** The cliff texture belongs to the low side of the boundary. */
export function isCliffFaceVisible(face: TerrainFaceTriangle, camera: Field3dCamera): boolean {
  const edge = face.vertices[0];
  if (face.side === 'east') return camera.targetX > edge.x;
  if (face.side === 'west') return camera.targetX < edge.x;
  const cameraZ = camera.targetZ + camera.focalLength * camera.cosPitch;
  return cameraZ > edge.z;
}

export const TERRAIN_BRIGHTNESS_STEPS = 4;

export const terrainBrightnessBand = (level: number): number => Math.min(level, TERRAIN_BRIGHTNESS_STEPS);

export const shouldRenderTerrainProp = (x: number, y: number, blocked: boolean): boolean =>
  blocked || (x + y) % 2 === 0;

export const appleTreeFrame = (x: number, y: number): number =>
  ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 8) % 4;

export const PLAYER_BILLBOARD_DATA_KEY = 'nq.playerBillboard';
export const ENEMY_BILLBOARD_DATA_KEY = 'nq.enemyBillboard';

type ProjectedBounds = { left: number; right: number; top: number; bottom: number };

function overlapsProjectedBounds(left: ProjectedBounds, right: ProjectedBounds): boolean {
  return (
    left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top
  );
}

export function terrainPropObscuresBillboard(
  depth: number,
  prop: ProjectedBounds,
  billboards: readonly { depth: number; bounds: ProjectedBounds }[],
): boolean {
  return billboards.some(
    (billboard) => depth >= billboard.depth && overlapsProjectedBounds(prop, billboard.bounds),
  );
}

export function orchardTreeDepth(
  depth: number,
  tree: ProjectedBounds,
  hero: { depth: number; bounds: ProjectedBounds } | null,
): number {
  if (hero && overlapsProjectedBounds(tree, hero.bounds)) return Math.min(depth, hero.depth - 1);
  return depth;
}

/** Recovers the ground point from the elevation-offset 2D anchor used by existing field sprites. */
export function fieldPointForBillboard(
  elevation: TerrainElevation,
  tileSize: number,
  x: number,
  displayedY: number,
  appliedElevation?: number,
): Field3dPoint {
  if (appliedElevation !== undefined) {
    const height = appliedElevation * ELEVATION_UNIT_PX;
    return { x, height, z: displayedY + height };
  }
  const tileX = Math.floor(x / tileSize);
  const tileY = Math.floor(displayedY / tileSize);
  return {
    x,
    height: elevationAt(elevation, tileX, tileY) * ELEVATION_UNIT_PX,
    z: displayedY,
  };
}

const point = (x: number, z: number, elevation: number): Field3dPoint => ({
  x,
  height: elevation * ELEVATION_UNIT_PX,
  z,
});

export function buildTerrainGeometry(
  tileIds: readonly number[],
  elevation: TerrainElevation,
  tileSize: number,
  bounds: TerrainBounds,
): TerrainGeometry {
  const tops: TerrainTopTriangle[] = [];
  const faces: TerrainFaceTriangle[] = [];
  const rims: TerrainGeometry['rims'] = [];
  const endX = Math.min(elevation.width, bounds.x + bounds.width);
  const endY = Math.min(elevation.height, bounds.y + bounds.height);

  const addFace = (
    side: TerrainFaceTriangle['side'],
    topA: Field3dPoint,
    topB: Field3dPoint,
    bottomA: Field3dPoint,
    bottomB: Field3dPoint,
    tileId: number,
  ) => {
    const courses = Math.max(1, Math.round((topA.height - bottomA.height) / ELEVATION_UNIT_PX));
    for (let course = 0; course < courses; course++) {
      const band: TerrainFaceTriangle['band'] =
        courses === 1 ? 'single' : course === 0 ? 'top' : course === courses - 1 ? 'bottom' : 'middle';
      const high = topA.height - course * ELEVATION_UNIT_PX;
      const low = Math.max(bottomA.height, high - ELEVATION_UNIT_PX);
      const a = { ...topA, height: high };
      const b = { ...topB, height: high };
      const c = { ...bottomA, height: low };
      const d = { ...bottomB, height: low };
      faces.push({ side, band, tileId, vertices: [a, b, c] }, { side, band, tileId, vertices: [c, b, d] });
    }
  };

  for (let y = Math.max(0, bounds.y); y < endY; y++) {
    for (let x = Math.max(0, bounds.x); x < endX; x++) {
      const tileId = tileIds[y * elevation.width + x] ?? -1;
      if (tileId < 0) continue;
      const level = elevationAt(elevation, x, y);
      const x0 = x * tileSize;
      const x1 = x0 + tileSize;
      const z0 = y * tileSize;
      const z1 = z0 + tileSize;
      const nw = point(x0, z0, level);
      const ne = point(x1, z0, level);
      const sw = point(x0, z1, level);
      const se = point(x1, z1, level);
      tops.push({ tileId, vertices: [nw, sw, ne] }, { tileId, vertices: [ne, sw, se] });

      // Inset the line onto the high surface and leave traversable steps open.
      if (level > 1) {
        const addRim = (neighborX: number, neighborY: number, a: Field3dPoint, b: Field3dPoint) => {
          if (neighborX < 0 || neighborY < 0 || neighborX >= elevation.width || neighborY >= elevation.height)
            return;
          const neighbor = elevationAt(elevation, neighborX, neighborY);
          if (level > neighbor && !canTraverseElevation(level, neighbor)) rims.push([a, b]);
        };
        addRim(x, y - 1, point(x0, z0 + 0.5, level), point(x1, z0 + 0.5, level));
        addRim(x, y + 1, point(x0, z1 - 0.5, level), point(x1, z1 - 0.5, level));
        addRim(x - 1, y, point(x0 + 0.5, z0, level), point(x0 + 0.5, z1, level));
        addRim(x + 1, y, point(x1 - 0.5, z0, level), point(x1 - 0.5, z1, level));
      }

      if (y + 1 < elevation.height) {
        const lower = elevationAt(elevation, x, y + 1);
        if (level > lower) addFace('south', sw, se, point(x0, z1, lower), point(x1, z1, lower), tileId);
      }
      if (x + 1 < elevation.width) {
        const lower = elevationAt(elevation, x + 1, y);
        if (level > lower) addFace('east', ne, se, point(x1, z0, lower), point(x1, z1, lower), tileId);
      }
      if (x > 0) {
        const lower = elevationAt(elevation, x - 1, y);
        if (level > lower) addFace('west', nw, sw, point(x0, z0, lower), point(x0, z1, lower), tileId);
      }
    }
  }

  return { tops, faces, rims };
}
