import limits from '../../../content/skill-mp-limits.json' with { type: 'json' };

const skillLimits: Readonly<Record<string, number>> = limits;

export function skillMpLimit(skillId: string): number {
  return skillLimits[skillId] ?? 12;
}

export function remainingSkillMp(mp: Readonly<Record<string, number>> | undefined, skillId: string): number {
  const limit = skillMpLimit(skillId);
  return Math.max(0, Math.min(limit, mp?.[skillId] ?? limit));
}

export function consumeSkillMp(mp: Record<string, number>, skillId: string): boolean {
  const remaining = remainingSkillMp(mp, skillId);
  if (remaining <= 0) return false;
  mp[skillId] = remaining - 1;
  return true;
}

export function hasSpentSkillMp(mp: Readonly<Record<string, number>> | undefined): boolean {
  return Object.entries(mp ?? {}).some(([id, value]) => value < skillMpLimit(id));
}

export function restoreSkillMp(mp: Record<string, number> | undefined, amount: number): void {
  if (!mp) return;
  for (const id of Object.keys(mp)) mp[id] = Math.min(skillMpLimit(id), mp[id]! + amount);
}
