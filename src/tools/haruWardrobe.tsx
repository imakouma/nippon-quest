import { Fragment } from 'preact';
import { islands } from '../../content/world/japan.json';
import { itemIconUrl } from '../rendering/itemIcons';
import { itemStatRows } from '../ui/itemStats';
import { elements, field, menu, slots, haruViewer as labels } from '../../content/i18n/ja.json';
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

const regionalWeapons = islands.map(({ name, areas }) => ({
  name: stripRuby(name),
  weapons: catalog.filter(
    (item) => item.kind === 'weapon' && item.areaOrigin && areas.includes(item.areaOrigin),
  ),
}));

function option(item: Item) {
  return (
    <option value={item.id} key={item.id}>
      {stripRuby(item.name)}
    </option>
  );
}

function WeaponDetails({ item }: { item: Item }) {
  return (
    <div class="weapon-details" aria-live="polite">
      <img width="40" height="40" src={itemIconUrl(item)} alt="" />
      <div>
        <strong>{elements[item.element ?? 'none']}</strong>
        <p>{stripRuby(item.blurb)}</p>
      </div>
      <dl>
        {itemStatRows(item).map(({ label, value }) => (
          <div key={label}>
            <dt>{stripRuby(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function HaruWardrobe({
  equipment,
  change,
}: {
  equipment: HeroEquipment;
  change: (value: HeroEquipment) => void;
}) {
  const weapon = catalog.find((item) => item.id === equipment.weapon);
  const gear = Object.values(equipment).filter(Boolean).join(',');
  return (
    <section class="editor wardrobe" aria-label={menu.equip}>
      <div class="toolbar">
        <h2>{menu.equip}</h2>
        <button class="restore" onClick={() => change({})}>
          {labels.resetLook}
        </button>
      </div>
      {(['weapon', 'head', 'chest', 'legs', 'feet'] as const).map((kind) => (
        <Fragment key={kind}>
          <label>
            {slots[kind]}
            <select
              value={equipment[kind] ?? ''}
              onChange={(e) => change({ ...equipment, [kind]: e.currentTarget.value || undefined })}
            >
              <option value="">{field.equipNone}</option>
              {kind === 'weapon'
                ? regionalWeapons.map(({ name, weapons }) => (
                    <optgroup key={name} label={name}>
                      {weapons.map(option)}
                    </optgroup>
                  ))
                : catalog.filter((item) => item.kind === kind).map(option)}
            </select>
          </label>
          {kind === 'weapon' && weapon && <WeaponDetails item={weapon} />}
        </Fragment>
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
