import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { resolveQuestGuidance } from '../../src/scenes/overworld/questGuidance';
import { setDictionary } from '../../src/ui/i18n';
import { content } from './helpers';

const signs = ['aomori', 'iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'];

describe('quest guidance', () => {
  it('points to the map when a regional boss becomes available', async () => {
    const c = await content();
    const game = createNewGame({ name: 'ハル', grade: 1 }, 1);
    game.progress.counters['story.prologue'] = 1;
    game.progress.areaSigns = signs;
    setDictionary({ field: { questDirection: { islandBoss: 'おしろ' } } });
    const result = resolveQuestGuidance({
      game,
      content: c,
      area: c.areas.get('aomori'),
      active: true,
      kind: 'field',
      region: 'nebuta',
      bosses: new Map(),
      gates: new Map(),
      blocked: new Set(),
      transitions: new Map(),
      locked: () => false,
      areaBoss: null,
      links: [],
      player: [1, 1],
      width: 10,
    });
    expect(result).toEqual({ direction: 'map', label: 'おしろ' });
  });
});
