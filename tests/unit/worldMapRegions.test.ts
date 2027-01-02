import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { earnAreaSign } from '../../src/core/progression/eventReward';
import { completeIsland } from '../../src/core/progression/island';
import { createNewGame } from '../../src/core/state/newGame';
import { worldMapRegionViews } from '../../src/scenes/overworld/mapModels';
import type { WorldMapData } from '../../src/ui/field/worldMapModel';
import { content } from './helpers';

const WORLD_MAP = JSON.parse(
  readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
) as WorldMapData;
const TOHOKU = ['aomori', 'iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'] as const;

describe('本編のにほんちず', () => {
  it('地方の浄化と訪問済みの県を区別して表示する', async () => {
    const c = await content();
    let gs = createNewGame({ name: 'ハル', grade: 1 }, 0);
    const visited = new Set(['aomori']);
    const regions = () =>
      worldMapRegionViews({ data: WORLD_MAP, content: c, game: gs, visited, kana: (s) => s });
    const area = (id: string) =>
      regions()
        .flatMap((r) => r.areas)
        .find((a) => a.id === id);
    expect(area('aomori')?.visited).toBe(true);
    expect(area('hokkaido')?.visited).toBe(false);
    for (const id of TOHOKU) gs = earnAreaSign(gs, id, 1);
    gs = completeIsland(gs, c.world, 'tohoku', 2);
    expect(regions().find((r) => r.id === 'tohoku')?.islandBoss.state).toBe('done');
    expect(area('iwate')?.visited).toBe(false);
    expect(area('hokkaido')?.visited).toBe(false);
    visited.add('hokkaido');
    expect(area('hokkaido')?.visited).toBe(true);
    gs = earnAreaSign(gs, 'hokkaido', 3);
    gs = completeIsland(gs, c.world, 'hokkaido', 4);
    expect(regions().find((r) => r.id === 'hokkaido')?.islandBoss.state).toBe('done');
    expect(area('ibaraki')?.visited).toBe(false);
    visited.add('ibaraki');
    expect(area('ibaraki')?.visited).toBe(true);
  });
});
