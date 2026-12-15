import { expect, it } from 'vitest';
import { battleGround, usesOrchard } from '../../src/scenes/battle/orchardConnection';

import {
  arenaForPreview,
  isOrchardPreview,
  previewBattleUrl,
  previewGrounds,
} from '../../src/scenes/battle/orchardSelection';
import { aomoriOpponents } from '../../src/rendering/orchardBattle/aomoriCast';

const launch = { enemyId: 'aomori-ringoron', encounterSource: { type: 'random' } } as const;

it('retains the Aomori cast and keeps comparison controls local', () => {
  const url = new URL('http://127.0.0.1:4174/');
  expect(usesOrchard(url, launch, false)).toBe(true);
  expect(usesOrchard(url, { ...launch, enemyId: 'tokyo-test' }, false)).toBe(false);
  expect(usesOrchard(url, { ...launch, presentation: 'side' }, false)).toBe(false);
  expect(
    usesOrchard(url, { enemyId: 'iwate-kagurabi', encounterSource: { type: 'aomori-rival' } }, false),
  ).toBe(true);
  url.search = '?debug=battle';
  expect(usesOrchard(url, launch, false)).toBe(false);
  url.searchParams.set('battleView', '3d');
  expect(usesOrchard(url, launch, false)).toBe(true);
  url.hostname = 'example.com';
  expect(usesOrchard(url, launch, false)).toBe(true);
  url.search = '';
  expect(usesOrchard(url, launch, false)).toBe(true);
  expect(usesOrchard(url, { ...launch, enemyId: 'tokyo-test' }, false)).toBe(false);
  expect(usesOrchard(url, { ...launch, presentation: 'side' }, false)).toBe(false);
  url.search = '?battleView=depth';
  expect(usesOrchard(url, launch, false)).toBe(true);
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
