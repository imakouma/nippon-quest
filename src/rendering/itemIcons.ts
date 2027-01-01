/** 装備は本編の3Dモデルを撮影する。消耗品・素材・大事なものは、産地ごとの色と形で立体的に描く。 */
import type { Item } from '../core/content/schemas';
import { itemIllustration } from './itemIllustration';
import { hasItemIllustration, itemIconDesign } from './itemIconDesign';
import { gearPortraitUrl } from './aomoriAvatar/gearPortrait';

const urls = new Map<string, string>();

// Keep the snapshot only in this page's memory. Never read a separate 2D asset for gear.
export function itemIconUrl({ id, kind }: Pick<Item, 'id' | 'kind'>): string {
  const hit = urls.get(id);
  if (hit) return hit;
  let url: string;
  if (hasItemIllustration(kind)) {
    const { shape, pal } = itemIconDesign({ id, kind });
    url = itemIllustration(id, shape, pal);
  } else {
    url = gearPortraitUrl(kind, id);
  }
  if (url) urls.set(id, url);
  return url;
}
