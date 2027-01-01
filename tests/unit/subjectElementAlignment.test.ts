import { describe, expect, it } from 'vitest';
import skills from '../../content/skills.json';
import mathSkills from '../../content/math-skills.json';
import kokugoSkills from '../../content/kokugo-skills.json';
import seikatsuSkills from '../../content/seikatsu-skills.json';
import { content } from './helpers';
import elements from '../../content/balance/elements.json';
import { ICONS, iconSvg } from '../../src/rendering/icons';

describe('教科と属性の対応', () => {
  const expected = { sansu: 'mizu', kokugo: 'hino', seikatsu: 'mori' } as Record<string, string>;
  const expectedElement = (skill: { id: string; subject: string }) =>
    skill.id === 'sk-katakana-shibari' ? 'hikari' : expected[skill.subject];
  it('３教科の技は算数＝水、国語＝火、生活科＝木', () => {
    for (const skill of [...skills, ...mathSkills, ...kokugoSkills, ...seikatsuSkills]) {
      if (expectedElement(skill)) expect(skill.element, skill.id).toBe(expectedElement(skill));
    }
  });
  it('問題に割り当てた技も実際に使う教科の属性を保つ', async () => {
    const c = await content();
    for (const skill of c.skills.values()) {
      if (expectedElement(skill)) expect(skill.element, skill.id).toBe(expectedElement(skill));
    }
  });
  it('水は火に強く、火は木に強く、木は水に強い', () => {
    expect(elements.multipliers.mizu.hino).toBeGreaterThan(1);
    expect(elements.multipliers.hino.mori).toBeGreaterThan(1);
    expect(elements.multipliers.mori.mizu).toBeGreaterThan(1);
    expect(elements.multipliers.hino.mizu).toBeLessThan(1);
    expect(elements.multipliers.mori.hino).toBeLessThan(1);
    expect(elements.multipliers.mizu.mori).toBeLessThan(1);
  });
  it('水・火・木のマークを対応する教科と共有する', () => {
    expect(ICONS['subj-sansu']).toBe(ICONS['el-mizu']);
    expect(ICONS['subj-kokugo']).toBe(ICONS['el-hino']);
    expect(ICONS['subj-seikatsu']).toBe(ICONS['el-mori']);
  });
  it('全属性と地図の記号は滑らかなSVGで描く', () => {
    for (const key of [
      ...elements.elements.map((id) => 'el-' + id),
      'town',
      'dungeon',
      'gate',
      'chest',
      'hero',
      'boss',
      'bridge',
      'tunnel',
      'rail',
      'ship',
    ]) {
      const svg = iconSvg(key);
      expect(svg, key).toContain('viewBox="0 0 24 24"');
      expect(svg, key).toContain('stroke-linejoin="round"');
      expect(svg, key).not.toContain('crispEdges');
    }
  });
});
