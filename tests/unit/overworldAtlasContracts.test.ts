import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CITY_LOOKS } from '../../scripts/data/towns';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';

describe('town atlas ownership', () => {
  it.each(Object.keys(CITY_LOOKS))('%s uses reserved city road gids', (prefecture) => {
    const map = JSON.parse(
      readFileSync(new URL(`../../maps/${prefecture}-town.json`, import.meta.url), 'utf8'),
    ) as {
      layers: { name: string; data?: number[] }[];
    };
    const ids = map.layers.find((layer) => layer.name === 'background')!.data!;
    expect(ids).toEqual(expect.arrayContaining(Object.values(CITY_ROAD_TILES)));
    expect(ids.filter((id) => [161, 162, 163].includes(id))).toEqual([]);
  });
});
