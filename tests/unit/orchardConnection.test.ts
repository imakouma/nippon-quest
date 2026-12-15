import { expect, it } from 'vitest';
import { battleGround, usesOrchard } from '../../src/scenes/battle/orchardConnection';

const launch = { enemyId: 'aomori-ringoron', encounterSource: { type: 'random' } } as const;

it('limits 3D to the Aomori cast and keeps comparison controls local', () => {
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
