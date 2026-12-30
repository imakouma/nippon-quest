import { field, menu, slots, haruViewer as labels } from '../../content/i18n/ja.json';
import type { Item } from '../core/content/schemas';
import { isEquip } from '../core/progression/inventory';
import type { HeroEquipment } from '../rendering/characters';
import { stripRuby } from '../ui/ruby';

const catalog = Object.values(
  import.meta.glob<Item>('../../content/items/{*-meisan-*,aomori-*,common-*}.json', {
    eager: true,
    import: 'default',
  }),
).filter(isEquip);

export function HaruWardrobe({
  equipment,
  change,
}: {
  equipment: HeroEquipment;
  change: (value: HeroEquipment) => void;
}) {
  const gear = Object.values(equipment).filter(Boolean).join(',');
  return (
    <section class="editor wardrobe" aria-label={menu.equip}>
      <div class="toolbar">
        <h2>{menu.equip}</h2>
        <button class="restore" onClick={() => change({})}>
          {labels.resetLook}
        </button>
      </div>
      {(['head', 'chest', 'legs', 'feet', 'weapon'] as const).map((kind) => (
        <label key={kind}>
          {slots[kind]}
          <select
            value={equipment[kind] ?? ''}
            onChange={(e) => change({ ...equipment, [kind]: e.currentTarget.value || undefined })}
          >
            <option value="">{field.equipNone}</option>
            {catalog
              .filter((item) => item.kind === kind)
              .map((item) => (
                <option value={item.id} key={item.id}>
                  {stripRuby(item.name)}
                </option>
              ))}
          </select>
        </label>
      ))}
      <div class="try-on">
        <a href={'/?debug=field&look=equipment&gear=' + gear} target="_blank" rel="noopener">
          {field.kindField}
        </a>
        <a href={'/?debug=battle&battleView=3d&look=equipment&gear=' + gear} target="_blank" rel="noopener">
          {labels.battle}
        </a>
      </div>
    </section>
  );
}
