import { CollectionPicture } from './CollectionPicture';
import { crestModel } from '../../rendering/collection/crests';
import { portrait } from '../../rendering/collection/portrait';
import type { ComponentChildren, RefObject } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { MenuEntry } from '../../shared/menuModel';
import { t } from '../i18n';
import { GameIcon } from '../GameIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import './treasureDex.css';

interface TreasurePagerProps {
  areas: [string, string][];
  area: string;
  onChange: (id: string) => void;
  renderPage: (id: string, active: boolean) => ComponentChildren;
}

export function TreasurePager({ areas, area, onChange, renderPage }: TreasurePagerProps) {
  const [direction, setDirection] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation>();
  const start = useRef<{ x: number; y: number; id: number; width: number } | null>(null);
  const offset = useRef(0);
  const transitionFrom = useRef(0);
  const index = areas.findIndex(([id]) => id === area);
  const firstIndex = Math.max(0, index - 1);
  const pages: [string, string][] = index < 0 ? [[area, '']] : areas.slice(firstIndex, index + 2);

  function settle(from: number) {
    const element = track.current;
    if (!element) return;
    animation.current?.cancel();
    element.style.transform = '';
    offset.current = 0;
    if (from && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation.current = element.animate(
        [{ transform: `translateX(${from}%)` }, { transform: 'translateX(0)' }],
        { duration: 340, easing: 'cubic-bezier(.2,.75,.25,1)' },
      );
    }
  }

  useLayoutEffect(() => {
    settle(transitionFrom.current);
    transitionFrom.current = 0;
  }, [area]);

  const move = (delta: number) => {
    const next = areas[index + delta];
    if (!next) {
      settle(offset.current);
      return;
    }
    transitionFrom.current = delta * 100 + offset.current;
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
        settle(0);
        start.current = {
          x: event.clientX,
          y: event.clientY,
          id: event.pointerId,
          width: event.currentTarget.getBoundingClientRect().width,
        };
      }}
      onPointerMove={(event) => {
        const origin = start.current;
        const element = track.current;
        if (!element || origin?.id !== event.pointerId) return;
        const dx = event.clientX - origin.x;
        const dy = event.clientY - origin.y;
        if (Math.abs(dx) <= Math.abs(dy) * 1.25 || Math.abs(dx) < 6) return;
        const delta = dx < 0 ? 1 : -1;
        const limit = areas[index + delta] ? 100 : 0;
        const travel = (dx / origin.width) * 100;
        offset.current = Math.max(-limit, Math.min(limit, travel));
        element.style.transform = `translateX(${offset.current}%)`;
      }}
      onPointerCancel={(event) => {
        if (start.current?.id !== event.pointerId) return;
        start.current = null;
        settle(offset.current);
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
        } else {
          settle(offset.current);
        }
      }}
    >
      <div ref={track} class="nq-treasure-track">
        {pages.map(([id], position) => {
          const relative = position + firstIndex - Math.max(0, index);
          const active = relative === 0;
          return (
            <div
              key={id}
              class={`nq-treasure-panel${active ? ' nq-treasure-page' : ''}`}
              data-position={relative}
              data-direction={active ? direction || undefined : undefined}
              inert={!active}
              aria-hidden={active ? undefined : true}
            >
              {renderPage(id, active)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface TreasureDexProps {
  entries: MenuEntry[];
  selected: number;
  onSelect: (index: number) => void;
  listRef?: RefObject<HTMLUListElement>;
  empty: string;
}

function TreasureArt({ entry, active = false }: { entry: MenuEntry; active?: boolean }) {
  const icon = entry.known ? entry.getIcon?.() : undefined;
  return icon && active ? (
    <CollectionPicture className="nq-treasure-art" src={icon} />
  ) : icon ? (
    <img class="nq-treasure-art" src={icon} alt="" />
  ) : (
    <span class="nq-treasure-art" aria-hidden="true">
      ？
    </span>
  );
}

export function TreasureDex({ entries, selected, onSelect, listRef, empty }: TreasureDexProps) {
  const titleId = useId();
  const entry = entries[selected];
  const set = entry?.treasureSet;
  if (!entry || !set) return <RubyLabel text={empty} as="p" />;
  const area = entry.group;
  const crest = area ? portrait('crest:' + area, () => crestModel(area), 384, -0.13, 0.18) : '';
  return (
    <div class="nq-treasure-dex">
      <section class="nq-treasure-set" aria-labelledby={titleId}>
        <div class="nq-treasure-heading">
          <h2 id={titleId}>
            <RubyLabel text={set.title} />
          </h2>
          <RubyLabel text={set.activation} />
        </div>
        <div class="nq-treasure-crest" aria-hidden="true">
          {crest ? <CollectionPicture src={crest} active={!!listRef} /> : <GameIcon name="star" scale={4} />}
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
        <TreasureArt entry={entry} active={!!listRef} />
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
