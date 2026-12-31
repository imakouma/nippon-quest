/** 技の種類と教科・単元の文言から演出の種類と所要時間を決める。 */
import type { Skill } from '../../core/content/schemas';

export type SkillKind = 'attack' | 'barrier' | 'heal' | 'scan' | 'weaken';
export type SubjectStyle = 'write' | 'equation' | 'lab' | 'stamp' | 'nature' | 'speech';

export interface SkillLook {
  kind: SkillKind;
  style: SubjectStyle;
  /** とぶ 字（1〜2 文字の みじかい もの） */
  glyphs: string[];
  /** きめで 大きく 出す ことば（式・かんじ・えいご）。じゅんばんに つかう */
  big: string[];
  /** 字の 読み（「炎[ほのお]」の 炎 → ほのお）。きめの 大きな 字の 上に 小さく 出す */
  reading: Readonly<Record<string, string>>;
  /** 単元ごとの 追加の 演出（光の 単元は にじの 光、水の すがたは こおりと ゆげ …） */
  extra: 'prism' | 'ice' | 'map' | 'season' | 'creature' | null;
}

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
  'shakai.g3.legacy-cur-1403-01': 'map',
  'shakai.g4.todofuken': 'map',
  'seikatsu.g1.kisetsu': 'season',
  'seikatsu.g2.ikimono': 'creature',
};

/** i18n の キー（単元 id の . は キーの 区切りと まざるので _ に） */
export const unitFxKey = (unit: string): string => `skillFx.unit.${unit.replace(/\./g, '_')}`;
export const subjectFxKey = (subject: string): string => `skillFx.subject.${subject}`;
export const skillFxKey = (skillId: string): string => `skillFx.skill.${skillId}`;

function kindOf(sk: Pick<Skill, 'effect' | 'targetType'>): SkillKind {
  switch (sk.effect) {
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

/**
 * 技の 見た目。text は i18n の 文言を ひく 関数（ゲームでは tOpt、テストでは ja.json を ひく）。
 * 字の ことばは スペースで 区切る。1〜2 文字は とぶ 字、それより 長い（式・ことば）は きめの 字
 */
export function skillLook(
  sk: Pick<Skill, 'id' | 'subject' | 'unitHint' | 'effect' | 'targetType'>,
  text: (key: string) => string | undefined,
): SkillLook {
  const units = sk.unitHint ?? [];
  const split = (v: string | undefined) => (v ?? '').split(/\s+/).filter(Boolean);
  // 技の 名前に あう 字 → 単元の 字 → 教科の 字 の じゅん
  const own = split(text(skillFxKey(sk.id)));
  const words = own.length ? own : units.flatMap((u) => split(text(unitFxKey(u))));
  const raw = words.length ? words : split(text(subjectFxKey(sk.subject)));
  // 「炎[ほのお]」→ 字は 炎、読みは ほのお
  const reading: Record<string, string> = {};
  const pool = raw.map((w) => {
    const m = /^(.+)\[(.+)\]$/.exec(w);
    if (!m) return w;
    reading[m[1]!] = m[2]!;
    return m[1]!;
  });
  const glyphs = pool.filter((w) => [...w].length <= 2);
  const big = pool.filter((w) => [...w].length > 2);
  return {
    kind: kindOf(sk),
    style: SUBJECT[sk.subject],
    glyphs: glyphs.length ? glyphs : pool,
    big: big.length ? big : glyphs.slice(0, 1),
    reading,
    extra: units.map((u) => UNIT_EXTRA[u]).find((x) => !!x) ?? null,
  };
}
