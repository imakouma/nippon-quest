import type { ComponentChildren, RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { MenuEntry } from '../../shared/menuModel';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import './treasureDex.css';

interface TreasurePagerProps {
  areas: [string, string][];
  area: string;
  onChange: (id: string) => void;
  children: ComponentChildren;
}

export function TreasurePager({ areas, area, onChange, children }: TreasurePagerProps) {
  const [direction, setDirection] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const index = areas.findIndex(([id]) => id === area);
  const move = (delta: number) => {
    const next = areas[index + delta];
    if (!next) return;
    setDirection(delta);
    onChange(next[0]);
  };

  return (
    <div
      class="nq-treasure-viewport"
      role="region"
      aria-label={displayText(t('field.treasurePages'))}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'PageDown' && event.key !== 'PageUp') return;
        event.preventDefault();
        event.stopPropagation();
        const viewport = event.currentTarget;
        viewport.focus({ preventScroll: true });
        move(event.key === 'PageDown' ? 1 : -1);
      }}
      onPointerDown={(event) => {
        if (
          event.button !== 0 ||
          !event.isPrimary ||
          !(event.target instanceof Element) ||
          event.target.closest('.nq-treasure-list')
        )
          return;
        if (event.pointerType === 'mouse') {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      }}
      onPointerCancel={(event) => {
        if (start.current?.id === event.pointerId) start.current = null;
      }}
      onPointerUp={(event) => {
        const origin = start.current;
        if (origin?.id !== event.pointerId) return;
        start.current = null;
        const dx = event.clientX - origin.x;
        const dy = event.clientY - origin.y;
        if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          move(dx < 0 ? 1 : -1);
        } else if (event.pointerType === 'mouse' && Math.hypot(dx, dy) <= 6) {
          const bounds = event.currentTarget.getBoundingClientRect();
          move(origin.x < bounds.left + bounds.width / 2 ? -1 : 1);
        }
      }}
    >
      <div key={area} class="nq-treasure-page" data-direction={direction || undefined}>
        {children}
      </div>
    </div>
  );
}

interface TreasureDexProps {
  entries: MenuEntry[];
  selected: number;
  onSelect: (index: number) => void;
  listRef: RefObject<HTMLUListElement>;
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

export function TreasureDex({ entries, selected, onSelect, listRef, empty }: TreasureDexProps) {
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
    </div>
  );
}
