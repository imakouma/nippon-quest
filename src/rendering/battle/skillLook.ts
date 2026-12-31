/** 技の種類、教科、単元から3D戦闘の演出時間を決める。 */
import type { Skill } from '../../core/content/schemas';

export type SkillKind = 'attack' | 'barrier' | 'heal' | 'scan' | 'weaken';
export type SubjectStyle = 'write' | 'equation' | 'lab' | 'stamp' | 'nature' | 'speech';

export type SkillLook = {
  kind: SkillKind;
  extra: 'prism' | 'ice' | null;
} & ({ style: 'equation'; equations: readonly string[] } | { style: Exclude<SubjectStyle, 'equation'> });

const SUBJECT: Record<Skill['subject'], SubjectStyle> = {
  kokugo: 'write',
  sansu: 'equation',
  rika: 'lab',
  shakai: 'stamp',
  seikatsu: 'nature',
  eigo: 'speech',
};

/** 単元 → 追加の 演出 */
const UNIT_EXTRA: Readonly<Record<string, SkillLook['extra']>> = {
  'rika.g3.legacy-cur-1503-05': 'prism',
  'rika.g4.mizu-no-sugata': 'ice',
};

function kindOf(effect: Skill['effect']): SkillKind {
  switch (effect) {
    case 'heal':
      return 'heal';
    case 'buff':
      return 'barrier';
    case 'scan':
      return 'scan';
    case 'debuff':
    case 'status':
      return 'weaken';
    default:
      return 'attack';
  }
}

export function skillLook(
  sk: Pick<Skill, 'id' | 'subject' | 'unitHint' | 'effect'>,
  text: (key: string) => string | undefined,
): SkillLook {
  const kind = kindOf(sk.effect);
  const style = SUBJECT[sk.subject];
  const units = sk.unitHint ?? [];
  if (style !== 'equation') {
    const extra = style === 'lab' ? (units.map((u) => UNIT_EXTRA[u]).find(Boolean) ?? null) : null;
    return { kind, style, extra };
  }

  // 算数の待ち時間は式の桁数で変わる。技専用の式を優先し、単元の式は指定順に使う。
  const formulas =
    text(`skillFx.skill.${sk.id}`) ||
    units
      .map((u) => text(`skillFx.unit.${u.replace(/\./g, '_')}`))
      .filter(Boolean)
      .join(' ') ||
    text('skillFx.subject.sansu');
  return { kind, style, extra: null, equations: formulas?.trim().split(/\s+/) ?? [] };
}
