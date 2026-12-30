import type { Item } from '../core/content/schemas';
import { t } from './i18n';

export const STAT_LABELS: Readonly<Record<string, string>> = {
  hp: 'field.statHp',
  mp: 'field.statMp',
  scienceAtk: 'field.statScienceAtk',
  humanitiesAtk: 'field.statHumanitiesAtk',
  scienceDef: 'field.statScienceDef',
  humanitiesDef: 'field.statHumanitiesDef',
  spd: 'field.statSpd',
  wis: 'field.statWis',
};

export function itemStatRows(item: Item): { label: string; value: string }[] {
  return Object.entries(item.stats ?? {})
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]))
    .map(([key, value]) => ({
      label: STAT_LABELS[key] ? t(STAT_LABELS[key]) : key.toUpperCase(),
      value: `${value >= 0 ? '+' : ''}${value}`,
    }));
}

export function withWeaponElement(label: string, item: Item): string {
  return item.kind === 'weapon' ? [label, t('elements.' + (item.element ?? 'none'))].join(' ・ ') : label;
}
