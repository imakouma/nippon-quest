import data from '../../public/worldmap.json';
import { regionMiniMapView } from '../../src/scenes/overworld/mapModels';
import type { WorldMapData } from '../../src/ui/field/worldMapModel';
import { base, type Point } from './field';

export function fieldMap({ x, z }: Point) {
  return regionMiniMapView({
    data: data as WorldMapData,
    areaId: 'aomori',
    base,
    heroOnBase: [x, z],
    revealAll: true,
  })!;
}
