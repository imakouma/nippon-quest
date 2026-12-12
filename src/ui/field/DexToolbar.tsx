import type { MenuEntry } from '../../shared/menuModel';
import { DexRegionPicker } from './DexRegionPicker';

export function dexAreaGroups(entries: readonly MenuEntry[]): [string, string][] {
  return [
    ...new Map(entries.filter((entry) => entry.group).map((entry) => [entry.group!, entry.groupLabel!])),
  ];
}

interface DexToolbarProps {
  groups: [string, string][];
  activeGroup: string;
  onSelectArea: (group: string) => void;
}

export function DexToolbar({ groups, activeGroup, onSelectArea }: DexToolbarProps) {
  return (
    <div class="nq-dex-toolbar">
      {groups.length > 0 && <DexRegionPicker groups={groups} value={activeGroup} onSelect={onSelectArea} />}
    </div>
  );
}
