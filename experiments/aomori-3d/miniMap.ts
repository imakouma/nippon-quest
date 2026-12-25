import data from '../../public/worldmap.json';
import { regionMiniMapView } from '../../src/scenes/overworld/mapModels';
import type { RegionMiniView } from '../../src/ui/field/RegionMiniMap';
import type { WorldMapData } from '../../src/ui/field/worldMapModel';
import { field, type Point } from './field';

export function fieldMap({ x, z }: Point, source = field): RegionMiniView {
  const { area, base } = source;
  if (source.id === 'tokyo-enclave') {
    // The inset is its own chart. Its coordinates cannot be projected onto mainland Tokyo.
    const { key, tiles, width, height } = base;
    const land: [number, number, number, number] = [0, 0, width - 1, height - 1];
    return {
      id: key,
      width,
      height,
      rows: [],
      areas: [],
      here: 0,
      hero: [x + 0.5, z + 0.5],
      focus: land,
      detail: { key, width, tiles, land },
    };
  }
  return regionMiniMapView({
    data: data as WorldMapData,
    areaId: area.id,
    base,
    heroOnBase: [x, z],
    revealAll: true,
  })!;
}
