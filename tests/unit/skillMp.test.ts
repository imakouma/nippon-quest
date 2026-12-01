import { describe, expect, it } from 'vitest';
import { consumeSkillMp, remainingSkillMp, skillMpLimit } from '../../src/core/battle/skillMp';
import limits from '../../content/skill-mp-limits.json' with { type: 'json' };
import skills from '../../content/skills.json';
import math from '../../content/math-skills.json';
import kokugo from '../../content/kokugo-skills.json';
import rika from '../../content/rika-skills.json';
import shakai from '../../content/shakai-skills.json';
import seikatsu from '../../content/seikatsu-skills.json';
import eigo from '../../content/eigo-skills.json';

describe('技ごとのMP', () => {
  it('全技に正の上限がある', () => {
    for (const skill of [...skills, ...math, ...kokugo, ...rika, ...shakai, ...seikatsu, ...eigo]) {
      expect(limits, skill.id).toHaveProperty(skill.id);
      expect(skillMpLimit(skill.id), skill.id).toBeGreaterThan(0);
    }
  });
  it('未使用の技は満タンから始まり、その技だけ1ずつ減る', () => {
    const mp = {};
    const limit = skillMpLimit('sk-kazoe-giri');
    expect(remainingSkillMp(mp, 'sk-kazoe-giri')).toBe(limit);
    expect(consumeSkillMp(mp, 'sk-kazoe-giri')).toBe(true);
    expect(remainingSkillMp(mp, 'sk-kazoe-giri')).toBe(limit - 1);
    expect(remainingSkillMp(mp, 'sk-tashizan-giri')).toBe(skillMpLimit('sk-tashizan-giri'));
    const empty = { 'sk-kazoe-giri': 0 };
    expect(consumeSkillMp(empty, 'sk-kazoe-giri')).toBe(false);
    expect(empty['sk-kazoe-giri']).toBe(0);
  });
});

it('使用済みの技は回復量分戻り、上限を超えない', async () => {
  const { hasSpentSkillMp, restoreSkillMp } = await import('../../src/core/battle/skillMp');
  const mp = { 'sk-kazoe-giri': 0 };
  expect(hasSpentSkillMp(mp)).toBe(true);
  restoreSkillMp(mp, 2);
  expect(mp['sk-kazoe-giri']).toBe(2);
  restoreSkillMp(mp, 999);
  expect(mp['sk-kazoe-giri']).toBe(skillMpLimit('sk-kazoe-giri'));
  expect(hasSpentSkillMp(mp)).toBe(false);
});
