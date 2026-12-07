import { expect, it } from 'vitest';
import { elementMultiplier } from '../../src/core/battle/damage';
import { elementTableSchema, type Element } from '../../src/core/content/schemas';
import { read } from './helpers';

it('6教科の各属性が相性図どおりの倍率で攻撃する', async () => {
  const table = elementTableSchema.parse(await read('balance/elements.json'));
  const active = ['hino', 'mizu', 'mori', 'tsuchi', 'denki', 'esper'] as const;
  const major: Record<(typeof active)[number], Element> = {
    hino: 'mori',
    mizu: 'hino',
    mori: 'mizu',
    tsuchi: 'denki',
    denki: 'esper',
    esper: 'tsuchi',
  };
  const minor: typeof major = {
    hino: 'esper',
    mizu: 'tsuchi',
    mori: 'denki',
    tsuchi: 'hino',
    denki: 'mizu',
    esper: 'mori',
  };
  for (const attack of active) {
    for (const defend of active) {
      const expected =
        major[attack] === defend
          ? 2
          : major[defend] === attack
            ? 0.5
            : minor[attack] === defend
              ? 1.5
              : minor[defend] === attack
                ? 0.75
                : 1;
      expect(elementMultiplier(attack, defend, table)).toBe(expected);
    }
  }
  for (const legacy of ['kaze', 'hikari', 'yami', 'none'] as const) {
    expect(elementMultiplier(legacy, 'denki', table)).toBe(1);
    expect(elementMultiplier('esper', legacy, table)).toBe(1);
  }
});
