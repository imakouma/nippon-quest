import { bundledFetchReader } from '../src/core/content/loader';
import { musubiDamaMultiplier } from '../src/core/battle/musubiDama';
import { KNOWLEDGE_TALISMAN_IDS } from '../src/shared/musubiDama';
import { itemIconUrl } from '../src/rendering/itemIcons';
import { displayText } from '../src/ui/ruby';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const itemIds = [
  'common-musubi-dama',
  'common-kizuna-musubi-dama',
  'common-kiwami-musubi-dama',
  ...Object.values(KNOWLEDGE_TALISMAN_IDS),
];
const read = bundledFetchReader(base + '/content');
const items = await Promise.all(itemIds.map((id) => read('items/' + id + '.json')));
const gallery = document.getElementById('talismans');

for (const item of items) {
  const figure = document.createElement('figure');
  const image = document.createElement('img');
  image.src = itemIconUrl(item);
  image.alt = '';
  const caption = document.createElement('figcaption');
  caption.textContent = displayText(item.name);
  const detail = document.createElement('small');
  const subject = Object.entries(KNOWLEDGE_TALISMAN_IDS).find(([, id]) => id === item.id)?.[0];
  detail.textContent = [
    item.price + 'G',
    subject ? '教科一致 ' : '',
    musubiDamaMultiplier(item.id, subject) + '倍',
  ].join(' ');
  caption.append(detail);
  figure.append(image, caption);
  gallery.append(figure);
}
