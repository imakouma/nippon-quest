import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { acceptMission } from '../../src/core/progression/town';
import { adventureGoals, journalMapProps } from '../../src/scenes/overworld/adventureJournal';
import type { AreaMapView } from '../../src/ui/field/AreaMap';
import { content } from './helpers';

describe('ぼうけんの てちょう', () => {
  it('見えている目的だけに地図上の位置を付け、完了した依頼は除く', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const base = createNewGame({ name: 'ハル', grade: 1 });
    const accepted = acceptMission(base, area.missions[0]!);
    const map: AreaMapView = {
      key: 'aomori-field',
      width: 10,
      height: 10,
      tiles: [],
      hero: null,
      region: null,
      marks: [
        { x: 2, y: 3, kind: 'boss' },
        { x: 4, y: 5, kind: 'dungeon' },
        { x: 6, y: 7, kind: 'town' },
      ],
    };
    const build = (game: typeof base) =>
      adventureGoals({ map, area, game, monsters: c.monsters, items: c.items, text: (key) => key });
    expect(build(accepted).map((goal) => [goal.id, goal.at])).toEqual([
      ['region-boss', [2, 3]],
      ['area-dungeon', [4, 5]],
      [area.missions[0]!.id, null],
    ]);
    accepted.progress.counters['defeat:aomori-ringoron'] = 3;
    expect(build(accepted).at(-1)?.at).toEqual([6, 7]);
    accepted.progress.missions[area.missions[0]!.id]!.status = 'done';
    accepted.progress.areaSigns.push('aomori');
    expect(build(accepted).map((goal) => goal.id)).toEqual(['region-boss']);
  });

  it('手帳を開き直したとき選択を復元し、存在しない目的は解除する', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const game = createNewGame({ name: 'ハル', grade: 1 });
    const map: AreaMapView = {
      key: 'aomori-field',
      width: 10,
      height: 10,
      tiles: [],
      hero: null,
      region: null,
      marks: [{ x: 2, y: 3, kind: 'boss' }],
    };
    const data = new Map<string, unknown>();
    const props = () => journalMapProps(map, area, game, c, data);
    expect(props().selectedGoalId).toBeNull();
    props().onSelectGoal('region-boss');
    expect(props().selectedGoalId).toBe('region-boss');
    map.marks = [];
    expect(props().selectedGoalId).toBeNull();
  });
});
