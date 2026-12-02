import type { MenuTab } from '../../shared/menuModel';
import { t } from '../i18n';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { DexRegionPicker } from './DexRegionPicker';

interface DexToolbarProps {
  isTreasure: boolean;
  groups: [string, string][];
  activeGroup: string;
  onTab: (tab: MenuTab) => void;
  onSelectArea: (group: string) => void;
}

export function DexToolbar({ isTreasure, groups, activeGroup, onTab, onSelectArea }: DexToolbarProps) {
  return (
    <div class="nq-dex-toolbar">
      <div class="nq-menu-subtabs" role="group" aria-label={t('field.dexGroup')}>
        <button
          type="button"
          class={`nq-opt ${!isTreasure ? 'nq-focus' : ''}`}
          aria-pressed={!isTreasure}
          onClick={() => onTab('monsters')}
        >
          {t('field.tabMonsters')}
        </button>
        <button
          type="button"
          class={`nq-opt ${isTreasure ? 'nq-focus' : ''}`}
          aria-label={displayText(t('field.tabSpecialties'))}
          aria-pressed={isTreasure}
          onClick={() => onTab('specialties')}
        >
          <RubyLabel text={t('field.tabSpecialties')} />
        </button>
      </div>
      {groups.length > 0 &&
        (isTreasure ? (
          <select
            class="nq-dex-region-select"
            aria-label={displayText(t('field.treasureArea'))}
            value={activeGroup}
            onChange={(event) => onSelectArea(event.currentTarget.value)}
          >
            {groups.map(([id, label]) => (
              <option key={id} value={id}>
                {displayText(label)}
              </option>
            ))}
          </select>
        ) : (
          <DexRegionPicker groups={groups} value={activeGroup} onSelect={onSelectArea} />
        ))}
    </div>
  );
}
