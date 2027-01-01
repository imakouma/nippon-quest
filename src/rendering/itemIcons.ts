import type { Item } from '../core/content/schemas';
import { hasItemIllustration } from './itemIconDesign';
import { gearModel } from './aomoriAvatar/gearPortrait';
import { itemModel } from './collection/items';
import { portrait } from './collection/portrait';

/** 一覧と発見時のカットイン、道具の窓で同じ立体模型を使う。 */
export function itemIconUrl({ id, kind }: Pick<Item, 'id' | 'kind'>): string {
  if (hasItemIllustration(kind)) return portrait(id, () => itemModel({ id, kind }));
  const make = () => gearModel(kind, id);
  return kind === 'weapon' ? portrait(id, make, 128, -0.22, 0.12, -0.72) : portrait(id, make, 128, -0.37);
}
