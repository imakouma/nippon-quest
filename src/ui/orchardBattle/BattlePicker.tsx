import { ModelViewer } from './ModelViewer';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { BackdropKind } from '../../rendering/battle/pixelArt';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import ja from '../../../content/i18n/orchard-battle.json';
import aomoriSheet from './cast.webp';
import './picker.css';

const labels = ja.picker;
const sheets = import.meta.glob<string>(['./west/*.webp', './east/*.webp'], {
  eager: true,
  import: 'default',
  query: '?url',
});
interface Opponent {
  id: string;
  name: string;
  isBoss: boolean;
  forms: readonly { id: string; index: number }[];
}
interface CastPage {
  area: string;
  sheet: 'east' | 'west';
  region: string;
  name: string;
  columns: number;
  rows: number;
  opponents: readonly Opponent[];
}
interface PickerProps {
  pages: readonly CastPage[];
  initialArea: number;
  grounds: readonly BackdropKind[];
  initialEnemy: string;
  initialGround: BackdropKind;
  initiallyOpen: boolean;
  finished: boolean;
  onStart(id: string, ground: BackdropKind): void;
}

function cell(index: number, columns: number, rows: number) {
  return {
    backgroundPosition:
      ((index % columns) * 100) / (columns - 1) +
      '% ' +
      (Math.floor(index / columns) * 100) / (rows - 1) +
      '%',
  };
}
function portrait(index: number, page: CastPage, transformed = false) {
  const columns = transformed ? 6 : page.columns;
  const rows = transformed ? (page.sheet === 'east' ? 4 : 5) : page.rows;
  const file =
    page.area === 'aomori' && !transformed
      ? aomoriSheet
      : sheets['./' + page.sheet + '/' + (transformed ? 'forms' : page.area) + '.webp'];
  return {
    ...cell(index, columns, rows),
    backgroundImage: file ? 'url(' + file + ')' : undefined,
    backgroundSize: columns * 100 + '% ' + rows * 100 + '%',
  };
}

function Crown() {
  return (
    <svg class="orchard-crown" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m2 6 5.6 4L12 3l4.4 7L22 6l-2 12H4Z M5 21h14"
        fill="#ffdc51"
        stroke="#744212"
        stroke-linejoin="round"
        stroke-width="1.6"
      />
    </svg>
  );
}
function Pin() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 22C9.8 19 4 14.2 4 9a8 8 0 1 1 16 0c0 5.2-5.8 10-8 13Z" fill="currentColor" />
      <circle cx="12" cy="9" r="3" fill="#173752" />
    </svg>
  );
}

export function BattlePicker(props: PickerProps) {
  const [open, setOpen] = useState(props.initiallyOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        class="orchard-toggle"
        type="button"
        aria-haspopup="dialog"
        ref={trigger}
        hidden={open}
        onClick={() => {
          playSfx('select');
          setOpen(true);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 7h17l-4-4m5 14H4l4 4" />
        </svg>
        {labels.open}
      </button>
      {open && (
        <Choices
          {...props}
          close={() => {
            playSfx('back');
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
          }}
        />
      )}
    </>
  );
}

function Choices({
  pages,
  initialArea,
  grounds,
  initialEnemy,
  initialGround,
  finished,
  close,
  onStart,
}: PickerProps & { close(): void }) {
  const [area, setArea] = useState(initialArea);
  const page = pages[area]!;
  const { opponents } = page;
  const [phase, setPhase] = useState(0);
  const [who, setWho] = useState(() => opponents.findIndex((m) => m.id === initialEnemy));
  const [place, setPlace] = useState(() => grounds.indexOf(initialGround));
  const [starting, setStarting] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  function chooseArea(index: number) {
    playSfx('move');
    const next = (index + pages.length) % pages.length;
    setArea(next);
    setWho(
      Math.max(
        0,
        pages[next]!.opponents.findIndex((m) => m.id === initialEnemy),
      ),
    );
    setPhase(0);
  }
  const selected = opponents[who]!;
  const form = selected.forms[phase - 1];
  const arena = grounds[place]!;
  const name = displayText(selected.name);
  const placeName = displayText(labels.placesById[arena]);
  useLayoutEffect(() => {
    const dialog = panel.current!;
    dialog.querySelector<HTMLElement>('[data-opponent][aria-pressed=true]')?.focus({ preventScroll: true });
    // The underlying battle listens on window. Keep its cursor and dialog untouched.
    function key(e: KeyboardEvent) {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!finished) close();
      }
      if (e.key === 'Tab') {
        const buttons = dialog.querySelectorAll<HTMLElement>('button,select');
        const first = buttons[0]!,
          last = buttons[buttons.length - 1]!;
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [close, finished]);
  return (
    <div
      ref={panel}
      class="orchard-selection"
      role="dialog"
      aria-modal="true"
      aria-label={area === 0 ? labels.title : displayText(page.name) + labels.battle}
    >
      <header>
        <div class="picker-navigation">
          <button type="button" aria-label={labels.previous} onClick={() => chooseArea(area - 1)}>
            ‹
          </button>
          <label>
            <select
              aria-label={labels.area}
              value={page.area}
              onChange={(e) => chooseArea(pages.findIndex((p) => p.area === e.currentTarget.value))}
            >
              {[...new Set(pages.map((p) => p.region))].map((region) => (
                <optgroup label={displayText(region)} key={region}>
                  {pages
                    .filter((p) => p.region === region)
                    .map((p) => (
                      <option value={p.area} key={p.area}>
                        {displayText(p.name)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <button type="button" aria-label={labels.next} onClick={() => chooseArea(area + 1)}>
            ›
          </button>
        </div>
        <h2>{area === 0 ? labels.title : labels.opponents}</h2>
        {!finished && (
          <button class="picker-back" type="button" onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="m15 4-8 8 8 8"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                fill="none"
              />
            </svg>
            {ja.close}
          </button>
        )}
      </header>
      <div
        class="picker-cast"
        data-area={page.area}
        style={{
          gridTemplateColumns: 'repeat(' + page.columns + ',1fr)',
          gridTemplateRows: 'repeat(' + page.rows + ',1fr)',
        }}
        role="group"
        aria-label={labels.opponents}
      >
        {opponents.map((m, i) => {
          const title = displayText(m.name) + (m.isBoss ? '（' + labels.boss + '）' : '');
          return (
            <button
              type="button"
              key={m.id}
              data-opponent={m.id}
              aria-pressed={who === i}
              aria-label={title}
              title={title}
              onClick={() => {
                playSfx('move');
                setWho(i);
                setPhase(0);
              }}
            >
              <span class="picker-portrait" style={portrait(i, page)} />
              {area !== 0 && (
                <span
                  class="picker-actor-name"
                  style={{
                    fontSize:
                      Math.min(16, (page.columns === 3 ? 138 : 99) / displayText(m.name).length) + 'px',
                  }}
                >
                  {displayText(m.name)}
                </span>
              )}
              {m.isBoss && <Crown />}
            </button>
          );
        })}
      </div>
      <div class="picker-places">
        <div class="picker-picture" style={cell(place, 4, 2)}>
          <span class="picker-portrait" style={portrait(form?.index ?? who, page, !!form)} />
          <ModelViewer id={form?.id ?? selected.id} name={name} />
          {selected.forms.length > 0 && (
            <button
              type="button"
              class="picker-form"
              aria-pressed={!!form}
              onClick={() => {
                playSfx('select');
                setPhase((phase + 1) % (selected.forms.length + 1));
              }}
            >
              {phase === 0 ? labels.form : phase === selected.forms.length ? labels.base : labels.nextForm}
            </button>
          )}
        </div>
        <div class="picker-maps" role="group" aria-label={labels.places}>
          {grounds.map((kind, i) => (
            <button
              key={kind}
              type="button"
              data-arena={kind}
              aria-pressed={place === i}
              onClick={() => {
                playSfx('move');
                setPlace(i);
              }}
            >
              <span style={cell(i, 4, 2)} />
              <b>{displayText(labels.placesById[kind])}</b>
            </button>
          ))}
        </div>
      </div>
      <div class="picker-summary" aria-live="polite" aria-atomic="true">
        {selected.isBoss && <span>{labels.boss}</span>}
        <strong style={{ fontSize: Math.min(23, 247 / name.length) + 'px' }}>{name}</strong>
        <Pin />
        {placeName}
      </div>
      <button
        type="button"
        class="picker-start"
        disabled={starting}
        onClick={() => {
          setStarting(true);
          playSfx('select');
          onStart(selected.id, arena);
        }}
      >
        {labels.start}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 4a1.5 1.5 0 0 1 2.25-1.3l14 8a1.5 1.5 0 0 1 0 2.6l-14 8A1.5 1.5 0 0 1 5 20Z"
            fill="currentColor"
          />
        </svg>
      </button>
    </div>
  );
}
