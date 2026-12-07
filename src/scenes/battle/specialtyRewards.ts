import type { ContentIndex } from '../../core/content/loader';
import { specialtyIndex, specialtyTreasureGain, withSpecialtyDrops } from '../../core/progression/specialty';
import type { GameState } from '../../core/state/schema';
import { t } from '../../ui/i18n';

type SpecialtyContent = Pick<ContentIndex, 'areas' | 'items'>;

const rewardSpecialties = new WeakMap<SpecialtyContent, ReturnType<typeof specialtyIndex>>();
const battleDropTables = new WeakMap<ContentIndex, ReturnType<typeof withSpecialtyDrops>>();

export function battleMonstersWithSpecialtyDrops(content: ContentIndex) {
  const cached = battleDropTables.get(content);
  if (cached) return cached;
  const { monsters, areas, items, settings } = content;
  const table = withSpecialtyDrops(monsters, areas, items, settings.specialtyDropRate);
  battleDropTables.set(content, table);
  return table;
}

export interface SpecialtyRewardView {
  name: string;
  blurb: string;
  powerText?: string;
  completeText?: string;
}

/** 戦闘ドロップの特産品を、初回発見ボーナス込みの表示モデルへ変換する。 */
export function specialtyRewardViews(
  game: GameState,
  drops: readonly string[],
  content: SpecialtyContent,
): SpecialtyRewardView[] {
  if (!drops.length) return [];
  let specialties = rewardSpecialties.get(content);
  if (!specialties) {
    specialties = specialtyIndex(content.areas, content.items);
    rewardSpecialties.set(content, specialties);
  }
  const preview = { ...game, dex: { ...game.dex, items: [...game.dex.items] } };
  const percent = (rate: number) => Math.round(rate * 1000) / 10;
  return [...new Set(drops)].flatMap((id) => {
    const specialty = specialties.get(id);
    if (!specialty) return [];
    const gain = specialtyTreasureGain(preview, id, content.areas, content.items);
    if (gain) preview.dex.items.push(id);
    return [
      {
        name: specialty.item.name,
        blurb: specialty.motif.blurb,
        powerText: gain
          ? t('field.specialtyPowerGain', {
              gain: percent(gain.gainRate),
              total: percent(gain.totalRate),
            })
          : undefined,
        completeText: gain?.complete ? t('field.specialtyAreaComplete', { area: gain.areaName }) : undefined,
      },
    ];
  });
}
