import type { RefObject } from 'preact';
import type { MenuEntry } from '../../shared/menuModel';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import './treasureDex.css';

interface TreasureDexProps {
  entries: MenuEntry[];
  selected: number;
  onSelect: (index: number) => void;
  listRef: RefObject<HTMLUListElement>;
  summary?: string;
  empty: string;
}

function TreasureArt({ entry }: { entry: MenuEntry }) {
  const icon = entry.known ? entry.getIcon?.() : undefined;
  return icon ? (
    <img class="nq-treasure-art" src={icon} alt="" />
  ) : (
    <span class="nq-treasure-art" aria-hidden="true">
      ？
    </span>
  );
}

export function TreasureDex({ entries, selected, onSelect, listRef, summary, empty }: TreasureDexProps) {
  const entry = entries[selected];
  const set = entry?.treasureSet;
  if (!entry || !set) return <RubyLabel text={empty} as="p" />;
  return (
    <div class="nq-treasure-dex">
      <section class="nq-treasure-set" aria-labelledby="nq-treasure-title">
        <div class="nq-treasure-heading">
          <h2 id="nq-treasure-title">
            <RubyLabel text={set.title} />
          </h2>
          <RubyLabel text={set.activation} />
        </div>
        <div class="nq-treasure-crest" aria-hidden="true">
          {set.crest ? <img src={set.crest} alt="" /> : <PixelIcon name="star" scale={4} />}
        </div>
        <RubyLabel text={set.effect} class="nq-treasure-effect" as="p" />
      </section>
      <ul ref={listRef} class="nq-treasure-list" aria-label={displayText(t('field.treasureList'))}>
        {entries.map((item, index) => (
          <li key={item.key}>
            <button
              type="button"
              data-menu-entry
              class={index === selected ? 'nq-focus' : undefined}
              aria-pressed={index === selected}
              aria-label={displayText(item.known ? item.name : (item.tag ?? item.name))}
              onClick={() => onSelect(index)}
            >
              <TreasureArt entry={item} />
              <RubyLabel text={item.known ? item.name : (item.tag ?? item.name)} />
            </button>
          </li>
        ))}
      </ul>
      <section class="nq-treasure-detail" aria-live="polite">
        <TreasureArt entry={entry} />
        <div>
          <h3>
            <RubyLabel text={entry.known ? entry.name : (entry.tag ?? entry.name)} />
          </h3>
          <p class="nq-treasure-item-meta">
            {entry.lines.map((line) => (
              <RubyLabel key={line} text={line} />
            ))}
          </p>
          {entry.blurb && <RubyLabel text={entry.blurb} as="p" />}
        </div>
      </section>
      {summary && <RubyLabel text={summary} class="nq-treasure-total" as="p" />}
    </div>
  );
}
