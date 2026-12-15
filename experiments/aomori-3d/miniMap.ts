import type { RegionMiniView } from '../../src/ui/field/RegionMiniMap';
import { cottage, fences, rocks, sign, terrain, trees, type Point } from './walk';

// Include two cells of scenery around the walkable orchard, then a backdrop
// wide enough for RegionMiniMap to keep the player centred near any edge.
const west = -11;
const north = -10;
const width = 24;
const height = 19;
const margin = 12;

// Tile IDs use the main game's areaMapTerrainColor palette.
function tileAt(x: number, z: number) {
  const kind = terrain(x, z);
  if (kind === 'water') return 153;
  if (kind === 'bridge') return 230;
  if (kind === 'stairs') return 12;
  const here = ([tx, tz]: readonly [number, number]) => x === tx && z === tz;
  if (trees.some(here)) return 11;
  if (rocks.some(here)) return 161;
  if (fences.some(here) || (x === sign.x && z === sign.z)) return 225;
  if (Math.abs(x - cottage.x) <= 1.5 && Math.abs(z - cottage.z) <= 1) return 242;
  // Sample the painted tracks in land.ts at the centres of the grid cells.
  if (
    z === 0 ||
    z === -7 ||
    (x === -1 && z < 0) ||
    (z === -1 && Math.abs(x - cottage.x) === 0.5) ||
    (z > 0 && (x === 0 || x === 8))
  )
    return 2;
  return kind === 'hill' ? 4 : 155;
}

const tiles = Array.from({ length: width * height }, (_, i) =>
  tileAt(west + (i % width), north + Math.floor(i / width)),
);
const rows = Array.from({ length: height + 2 * margin }, (_, row) =>
  Array.from({ length: width + 2 * margin }, (_, col) =>
    terrain(west + col - margin, north + row - margin) === 'water' ? '.' : 'a',
  ).join(''),
);

const orchard: RegionMiniView = {
  id: 'aomori-orchard',
  here: 0,
  width: width + 2 * margin,
  height: rows.length,
  rows,
  areas: [{ capital: [margin - west, margin - north] }],
  hero: null,
  focus: [margin, margin, margin + width - 1, margin + height - 1],
  detail: { key: 'aomori-orchard', width, tiles, land: [0, 0, width - 1, height - 1] },
};

export function orchardMap({ x, z }: Point): RegionMiniView {
  return { ...orchard, hero: [margin + x - west + 0.5, margin + z - north + 0.5] };
}
