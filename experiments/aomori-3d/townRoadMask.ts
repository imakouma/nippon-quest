import * as T from 'three';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { townMaps, type TownId } from './interior/towns';
import type { Scenery } from './scenery';

const paving = new Set([5, 15, 164, 165, ...Object.values(CITY_ROAD_TILES)]);

export function townRoadMask(town: TownId) {
  const map = townMaps[town];
  const background = map.layers.find((l) => l.name === 'background')!.data!;
  return {
    width: map.width,
    height: map.height,
    data: Uint8Array.from(background, (tile) => Number(paving.has(tile))),
  };
}

export type AddTownBuilding = (building: Scenery, bounds: T.Box3) => void;

// Distances from the building edge to the nearest curb, in quarter-turn order.
// The town camera looks from 17 tiles away and 18 above, so a tile of clearance
// allows at least a tile of height without the roof projecting onto the road.
function clearances(mask: ReturnType<typeof townRoadMask>, box: T.Box3) {
  const { min, max } = box;
  const { width, height, data } = mask;
  const gaps = [Infinity, Infinity, Infinity, Infinity];
  for (
    let z = Math.max(0, Math.floor(min.z - max.y));
    z <= Math.min(height - 1, Math.ceil(max.z + max.y));
    z++
  )
    for (
      let x = Math.max(0, Math.floor(min.x - max.y));
      x <= Math.min(width - 1, Math.ceil(max.x + max.y));
      x++
    ) {
      if (!data[z * width + x]) continue;
      if (x >= Math.round(min.x) && x <= Math.round(max.x)) {
        if (z < min.z) gaps[0] = Math.min(gaps[0]!, min.z - z - 0.5);
        if (z > max.z) gaps[2] = Math.min(gaps[2]!, z - max.z - 0.5);
      }
      if (z >= Math.round(min.z) && z <= Math.round(max.z)) {
        if (x < min.x) gaps[1] = Math.min(gaps[1]!, min.x - x - 0.5);
        if (x > max.x) gaps[3] = Math.min(gaps[3]!, x - max.x - 0.5);
      }
    }
  return gaps.map((gap, i) => {
    const depth = i % 2 ? max.x - min.x : max.z - min.z;
    // Scale height and depth together about the facade on the camera side.
    // Even a wall right on the curb retains a complete roof and visible windows.
    return T.MathUtils.clamp((depth + Math.max(0, gap)) / (depth + max.y), 0, 1);
  });
}

// Keep each roof, facade and its trim together. Only scale the rendered group.
// Collision and NPC clearance use the original building dimensions.
export function townStreetView(town: TownId, material: T.Material) {
  const mask = townRoadMask(town);
  const root = new T.Group();
  const lots: { group: T.Group; bounds: T.Box3; scales: number[] }[] = [];
  const add: AddTownBuilding = (building, bounds) => {
    const group = building.finish(material);
    root.add(group);
    lots.push({ group, bounds, scales: clearances(mask, bounds) });
  };
  function update(target: T.Vector3, angle: number) {
    const x = Math.sin(angle),
      z = Math.cos(angle);
    for (const {
      group,
      bounds: { min, max },
      scales,
    } of lots) {
      const edgeX = x > 0 ? max.x : min.x;
      const edgeZ = z > 0 ? max.z : min.z;
      const frontX = x > 0 ? min.x - target.x : target.x - max.x;
      const frontZ = z > 0 ? min.z - target.z : target.z - max.z;
      const sx = x * x * (1 - scales[x > 0 ? 1 : 3]!) * T.MathUtils.smoothstep(frontX, -1.5, 0.4);
      const sz = z * z * (1 - scales[z > 0 ? 0 : 2]!) * T.MathUtils.smoothstep(frontZ, -1.5, 0.4);
      group.position.set(edgeX * sx, 0, edgeZ * sz);
      group.scale.set(1 - sx, 1 - sx - sz, 1 - sz);
    }
  }
  return { root, add, update };
}
