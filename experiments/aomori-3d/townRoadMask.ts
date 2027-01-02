import * as T from 'three';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { townMaps, type TownId } from './interior/towns';

const paving = new Set([5, 15, 164, 165, ...Object.values(CITY_ROAD_TILES)]);

// One texel per map tile. x,z are tile centres in the renderer, and data starts at the north edge.
export function townRoadMask(town: TownId) {
  const map = townMaps[town];
  const background = map.layers.find((l) => l.name === 'background')!.data!;
  const data = Uint8Array.from(background, (tile) => (paving.has(tile) ? 255 : 0));
  const mask = new T.DataTexture(data, map.width, map.height, T.RedFormat);
  mask.needsUpdate = true;
  return mask;
}
