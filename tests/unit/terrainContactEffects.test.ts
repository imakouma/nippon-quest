import { describe, expect, it } from 'vitest';
import { GROUNDS, type Ground } from '../../src/core/world/ground';
import { contactEffectFor } from '../../src/core/world/terrainContact';
describe('地形の接地エフェクト方針', () => {
  it.each([
    ['grass', 'grass-swish'],
    ['forest', 'grass-swish'],
    ['mountain', 'dust'],
    ['beach', 'footprint'],
    ['shore', 'water-ripple'],
    ['farm', 'grass-swish'],
  ] as const)('%s は %s を使う', (ground, effect) => {
    expect(contactEffectFor(ground)).toBe(effect);
  });

  it('全 Ground を明示的に扱い、null と未知の地形では何も出さない', () => {
    expect(GROUNDS.map(contactEffectFor)).toHaveLength(GROUNDS.length);
    expect(contactEffectFor(null)).toBeNull();
    expect(contactEffectFor('lava' as Ground)).toBeNull();
  });
});
