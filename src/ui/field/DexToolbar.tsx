import { DexRegionPicker } from './DexRegionPicker';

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
