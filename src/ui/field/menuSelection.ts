import type { MenuEntry, MenuTab } from '../../shared/menuModel';

/** 表示中の地方に絞っても、選択位置は絞り込み前の一覧の添字で返す。 */
export function initialMenuIndex(
  tab: MenuTab,
  entries: readonly MenuEntry[],
  { focusKey, group }: { focusKey?: string; group?: string } = {},
): number {
  const visible = (entry: MenuEntry) => !group || entry.group === group;
  if (focusKey !== undefined) {
    const focused = entries.findIndex((entry) => visible(entry) && entry.key === focusKey);
    if (focused >= 0) return focused;
  }
  if (tab === 'monsters') {
    const known = entries.findIndex((entry) => visible(entry) && entry.known);
    if (known >= 0) return known;
  }
  return group ? entries.findIndex(visible) : 0;
}
