// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import type { BattleState } from '../../src/core/battle/types';
import type { ContentIndex } from '../../src/core/content/loader';
import type { mountField } from '../../src/scenes/battle/orchardField';
import { HudStore } from '../../src/ui/battle/store';
import { battleGround, connectOrchard } from '../../src/scenes/battle/orchardConnection';

import {
  arenaForPreview,
  isOrchardPreview,
  previewBattleUrl,
  previewGrounds,
} from '../../src/scenes/battle/orchardSelection';
import { aomoriOpponents } from '../../src/rendering/orchardBattle/aomoriCast';

const mocks = vi.hoisted(() => ({ mountField: vi.fn<typeof mountField>(), show3dError: vi.fn() }));
vi.mock('../../src/scenes/battle/orchardField', () => ({ mountField: mocks.mountField }));
vi.mock('../../src/ui/require3d', () => ({ show3dError: mocks.show3dError }));

afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, '', '/');
  vi.resetAllMocks();
});

function launchBattle(enemyId = 'aomori-ringoron', presentation?: 'side' | 'depth') {
  const root = document.createElement('div');
  document.body.append(root);
  const battle = connectOrchard(
    root,
    {
      enemyId,
      presentation,
      encounterId: 'test',
      level: 1,
      zone: 'field',
      encounterSource: { type: 'random' },
    },
    new HudStore(),
    () => ({ isBossBattle: false }) as BattleState,
    {} as ContentIndex,
    { hair: 0, skin: 0, cloth: 0 },
  );
  const curtain = root.querySelector<HTMLElement>('.nq-orchard-entrance')!;
  curtain.animate = vi.fn(() => ({ finished: Promise.resolve() }) as unknown as Animation);
  return { battle, curtain };
}

it.each([
  ['/', 'aomori-ringoron'],
  ['/?debug=battle', 'iwate-kagurabi'],
  ['/?debug=battle&battleView=side', 'osaka-hafuhafu-yaki'],
  ['/?debug=battle&battleView=depth', 'aomori-ringoron'],
])('always opens the 3D stage at %s even with a legacy save', async (url, id) => {
  history.replaceState(null, '', url);
  const dispose = vi.fn();
  const setGuard = vi.fn();
  const victory = vi.fn();
  const levelUp = vi.fn();
  const enter = vi.fn();
  const step = vi.fn();
  mocks.mountField.mockReturnValue({
    dispose,
    setGuard,
    victory,
    levelUp,
    enter,
    step,
    anchor: vi.fn(),
    play: vi.fn(),
  });
  const { battle, curtain } = launchBattle(id, 'side');
  expect(await battle.reveal(0)).toBe(true);
  expect(curtain.animate).toHaveBeenCalledOnce();
  battle.enter();
  battle.step(true);
  battle.step(false);
  expect(enter).toHaveBeenCalledOnce();
  expect(step.mock.calls).toEqual([[true], [false]]);
  battle.setGuard('iwate-kodamaru');
  battle.setGuard();
  expect(setGuard.mock.calls).toEqual([['iwate-kodamaru'], [undefined]]);
  battle.victory();
  battle.levelUp('ally');
  expect(victory).toHaveBeenCalledOnce();
  expect(levelUp).toHaveBeenCalledWith('ally');
  expect(mocks.show3dError).not.toHaveBeenCalled();
  mocks.mountField.mock.calls[0]![5]();
  expect(mocks.show3dError).toHaveBeenCalledOnce();
  battle.dispose();
  expect(dispose).toHaveBeenCalledOnce();
});

it('keeps the entrance covered if WebGL or a required model is unavailable', async () => {
  mocks.mountField.mockReturnValue(undefined);
  const { battle, curtain } = launchBattle();
  expect(await battle.reveal(0)).toBe(false);
  expect(curtain.isConnected).toBe(true);
  expect(curtain.animate).not.toHaveBeenCalled();
  expect(mocks.show3dError).toHaveBeenCalledOnce();
  battle.dispose();
  expect(curtain.isConnected).toBe(false);
});

it('ignores a late module after leaving battle', async () => {
  const { battle } = launchBattle();
  battle.dispose();
  expect(await battle.reveal(0)).toBe(false);
  expect(mocks.mountField).not.toHaveBeenCalled();
  expect(mocks.show3dError).not.toHaveBeenCalled();
});

it('chooses the encounter ground, with dungeon and boss stages taking priority', () => {
  for (const ground of ['farm', 'beach', 'shore', 'forest', 'mountain'] as const)
    expect(battleGround({ zone: 'field', ground }, false)).toBe(ground);
  expect(battleGround({ zone: 'field', ground: 'grass' }, false)).toBe('field');
  expect(battleGround({ zone: 'field' }, false)).toBe('field');
  expect(battleGround({ zone: 'dungeon', ground: 'mountain' }, false)).toBe('dungeon');
  expect(battleGround({ zone: 'dungeon' }, true)).toBe('boss');
});
it('lets any Aomori opponent fight in each arena, including bosses outside the festival', () => {
  const url = new URL(
    'http://127.0.0.1:4174/?debug=battle&battleView=3d&party=aomori&lv=5&grade=2&zone=dungeon&resetSaves=1&pick=1',
  );
  expect(aomoriOpponents).toHaveLength(30);
  expect(aomoriOpponents.some((id) => id.includes('.p'))).toBe(false);
  expect(previewGrounds).toHaveLength(8);
  for (const id of aomoriOpponents)
    for (const arena of previewGrounds) {
      const next = previewBattleUrl(url, id, arena);
      expect(arenaForPreview(next)).toBe(arena);
      expect(battleGround({ zone: 'field' }, true, next)).toBe(arena);
      expect(battleGround({ zone: 'field' }, false, next)).toBe(arena);
      expect(next.searchParams.get('zone')).toBe(arena === 'dungeon' ? 'dungeon' : null);
      expect(next.searchParams.get('enemy')).toBe(id);
      expect(next.searchParams.get('lv')).toBe('5');
      expect(next.searchParams.get('grade')).toBe('2');
      expect(next.searchParams.get('party')).toBe('aomori');
      expect(next.searchParams.has('resetSaves')).toBe(false);
      expect(next.searchParams.has('pick')).toBe(false);
    }
  expect(url.searchParams.get('zone')).toBe('dungeon');
});

it('ignores arena overrides outside explicitly selected 3D practice battles', () => {
  for (const q of [
    'arena=beach',
    'debug=battle&arena=farm',
    'battleView=3d&arena=dungeon',
    'debug=battle&battleView=3d&arena=invalid',
  ]) {
    expect(arenaForPreview(new URL('http://localhost:4174/?' + q))).toBeUndefined();
  }
  const live = new URL('https://example.org/?arena=beach&pick=1');
  expect(isOrchardPreview(live)).toBe(false);
  expect(battleGround({ zone: 'field' }, true, live)).toBe('boss');
  live.search = '?debug=battle&battleView=3d&arena=beach';
  expect(isOrchardPreview(live)).toBe(true);
  expect(arenaForPreview(live)).toBe('beach');
  expect(battleGround({ zone: 'field' }, true, live)).toBe('beach');
});
