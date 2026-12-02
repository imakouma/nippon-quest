import { t } from '../i18n';
import { displayText } from '../ruby';
import { DexRegionPicker } from './DexRegionPicker';

interface DexToolbarProps {
  isTreasure: boolean;
  groups: [string, string][];
  activeGroup: string;
  onSelectArea: (group: string) => void;
}

export function DexToolbar({ isTreasure, groups, activeGroup, onSelectArea }: DexToolbarProps) {
  return (
    <div class="nq-dex-toolbar">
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
