/** 持ち物・配置・詳細を同時に表示し、操作はSceneのcallbackへ渡す。 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { MenuIcon } from '../MenuIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import type { BagThing, BagOverlayProps } from './bagTypes';
import { BagDetails } from './BagDetails';
import { BagGrid, dropProblem } from './BagGrid';
import { Pic } from './BagVisuals';
import './field.css';
import './bag.css';

const RESERVE_COLUMNS = 4;

export type { BagThing, BagOverlayProps } from './bagTypes';
export function BagOverlay({
  hero,
  inBag,
  outside,
  cells,
  cols,
  rows,
  over,
  focusKey,
  message,
  flashKey,
  onToggle,
  onUse,
  onLeader,
  onEvolve,
  onGrow,
  onMove,
  onRosterRemove,
  onClose,
}: BagOverlayProps) {
  // ↑↓ の じゅん：主人公 → バッグの 中身 → あずけている もの
  const order = [hero, ...inBag, ...outside];
  const byKey = new Map(order.map((x) => [x.key, x]));
  const indexOf = (key?: string) =>
    Math.max(
      0,
      order.findIndex((x) => x.key === key),
    );
  const [sel, setSel] = useState(() => indexOf(focusKey));
  const [notice, setNotice] = useState<string | null>(null);
  const [showMessage, setShowMessage] = useState(true);
  const [filter, setFilter] = useState('all');
  const [dragKey, setDragKey] = useState<string | null>(null);
  const category = (x: BagThing) => (x.kind === 'item' ? (x.action === 'pack' ? 'tool' : 'storage') : x.kind);
  const firstReserveIndex = 1 + inBag.length;
  const shown: BagThing[] = [];
  const reserveIndexes: number[] = [];
  outside.forEach((thing, index) => {
    if (filter !== 'all' && category(thing) !== filter) return;
    shown.push(thing);
    reserveIndexes.push(firstReserveIndex + index);
  });
  const sig = order.map((x) => x.key).join(',');
  useEffect(() => setSel(indexOf(focusKey)), [focusKey, sig]);
  useEffect(() => setShowMessage(true), [message, focusKey, sig]);
  const m = order[Math.min(sel, order.length - 1)]!;
  useEffect(() => {
    if (outside.some((x) => x.key === m.key) && !shown.some((x) => x.key === m.key)) setSel(0);
  }, [m.key, filter, sig]);
  const boxRef = useRef<HTMLDivElement>(null);
  const pouchRef = useRef<HTMLUListElement>(null);
  // 初回はモーダルに任せ、選択後のフォーカスを次の絞り込み操作まで持ち越さない。
  const focusSelection = useRef(false);
  useModalFocus(boxRef, '[data-bag-key].nq-focus', true, { preserveFocusedChild: true });

  useLayoutEffect(() => {
    if (focusSelection.current) {
      boxRef.current?.querySelector<HTMLElement>('[data-bag-key].nq-focus')?.focus();
    }
    focusSelection.current = true;
  }, [m.key]);

  const pick = (k: number, moveFocus = true) => {
    if (!order[k]) return;
    if (k === sel) {
      boxRef.current?.querySelector<HTMLElement>(`[data-bag-key="${CSS.escape(order[k]!.key)}"]`)?.focus();
      return;
    }
    playSfx('move');
    focusSelection.current = moveFocus;
    setSel(k);
    setNotice(null);
    setShowMessage(false);
    if (!moveFocus) return;
    const el = boxRef.current?.querySelector(`[data-bag-key="${CSS.escape(order[k]!.key)}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  };
  const activateKey = (key: string) => {
    pick(indexOf(key));
  };
  const toggle = (key?: string) => {
    const target = key === undefined ? m : byKey.get(key);
    if (
      !target ||
      target.kind === 'hero' ||
      target.blockedReason ||
      (target.kind === 'item' && target.action !== 'pack')
    ) {
      playSfx('miss');
      return;
    }
    setNotice(null);
    setShowMessage(true);
    playSfx('select');
    onToggle(target.key);
  };
  const leader = () => {
    if (m.kind !== 'monster' || !m.inBag || m.leader) {
      playSfx('miss');
      return;
    }
    setShowMessage(true);
    playSfx('select');
    onLeader(m.key);
  };
  const evolve = () => {
    if (!m.evolve?.ok || !m.evolve.room) {
      playSfx('miss');
      return;
    }
    setShowMessage(true);
    onEvolve(m.key);
  };

  const visibleIndexes = [
    ...Array.from({ length: firstReserveIndex }, (_, index) => index),
    ...reserveIndexes,
  ];
  const orderKeys = order.map((x) => x.key);
  const live = useRef({ pick, toggle, onClose, sel, visibleIndexes, reserveIndexes, orderKeys });
  live.current = { pick, toggle, onClose, sel, visibleIndexes, reserveIndexes, orderKeys };
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isConfirm = e.key === 'Enter' || e.key === ' ';
      const isZ = e.key === 'z' || e.key === 'Z';
      if (e.repeat && (isConfirm || isZ)) {
        e.preventDefault();
        return;
      }
      const selectedItem =
        e.target instanceof HTMLElement ? e.target.closest<HTMLElement>('[data-bag-key]') : null;
      if (isConfirm && selectedItem) {
        e.preventDefault();
        selectedItem.click();
        return;
      }
      const focusedButton =
        isZ && !selectedItem && e.target instanceof Element
          ? e.target.closest<HTMLButtonElement>('button')
          : null;
      if (focusedButton && boxRef.current?.contains(focusedButton)) {
        e.preventDefault();
        focusedButton.click();
        return;
      }
      if (
        (isConfirm || isZ) &&
        e.target instanceof HTMLElement &&
        e.target.closest('button, input, select, textarea, [contenteditable="true"]') &&
        !(isZ && selectedItem)
      )
        return;
      const L = live.current;
      const focusedKey = selectedItem?.dataset.bagKey;
      const focusedIndex = focusedKey ? L.orderKeys.indexOf(focusedKey) : L.sel;
      const reserveIndex = L.reserveIndexes.indexOf(focusedIndex);
      if (reserveIndex >= 0 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const column = reserveIndex % RESERVE_COLUMNS;
        const next =
          e.key === 'ArrowUp'
            ? reserveIndex - RESERVE_COLUMNS
            : e.key === 'ArrowDown'
              ? reserveIndex + RESERVE_COLUMNS
              : e.key === 'ArrowLeft'
                ? column === 0
                  ? -1
                  : reserveIndex - 1
                : column === RESERVE_COLUMNS - 1
                  ? -1
                  : reserveIndex + 1;
        if (next >= 0 && next < L.reserveIndexes.length) L.pick(L.reserveIndexes[next]!);
        else if (e.key === 'ArrowUp' && reserveIndex < RESERVE_COLUMNS) {
          const beforeReserve = L.visibleIndexes.indexOf(L.reserveIndexes[0]!) - 1;
          if (beforeReserve >= 0) L.pick(L.visibleIndexes[beforeReserve]!);
        }
        e.preventDefault();
        return;
      }
      switch (e.key) {
        case 'ArrowUp':
        case 'ArrowLeft':
          if (L.visibleIndexes.length) {
            const i = L.visibleIndexes.indexOf(focusedIndex);
            L.pick(L.visibleIndexes[(i - 1 + L.visibleIndexes.length) % L.visibleIndexes.length]!);
          }
          break;
        case 'ArrowDown':
        case 'ArrowRight':
          if (L.visibleIndexes.length) {
            const i = L.visibleIndexes.indexOf(focusedIndex);
            L.pick(L.visibleIndexes[(i + 1) % L.visibleIndexes.length]!);
          }
          break;
        case 'Enter':
        case ' ':
        case 'z':
        case 'Z':
          L.toggle(selectedItem?.dataset.bagKey);
          break;
        case 'Escape':
        case 'x':
        case 'X':
          L.onClose();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const reserveTile = (x: BagThing) => (
    <li key={x.key}>
      <button
        type="button"
        data-bag-key={x.key}
        class={`nq-bag-reserve-tile ${x.key === m.key ? 'nq-focus' : ''}`}
        draggable={!x.blockedReason && (x.kind !== 'item' || x.action === 'pack')}
        aria-pressed={x.key === m.key}
        aria-label={displayText(x.name)}
        onDragStart={(e) => {
          e.dataTransfer?.setData('text/plain', x.key);
          setDragKey(x.key);
        }}
        onDragEnd={() => setDragKey(null)}
        onClick={() => activateKey(x.key)}
      >
        <span class="nq-bag-reserve-pic">
          <Pic x={x} size={2} />
        </span>
        {x.count !== undefined && x.count > 1 && <span class="nq-bag-reserve-count">×{x.count}</span>}
      </button>
    </li>
  );

  const itemsInBag = inBag.filter((x) => x.kind === 'item');
  const draggedThing = dragKey ? byKey.get(dragKey) : undefined;
  const canReturnItem = !!draggedThing?.inBag && draggedThing.kind !== 'hero';
  const returnItem = () => {
    if (!canReturnItem || !dragKey) return;
    setNotice(null);
    setShowMessage(true);
    onToggle(dragKey);
    setDragKey(null);
  };
  const pack = (thing: BagThing) => {
    setDragKey(null);
    if (thing.action !== 'pack') {
      setNotice(t('field.bagStorageOnly'));
      return;
    }
    if (thing.inBag) {
      setNotice(t('field.bagToolPlace'));
      return;
    }
    setNotice(null);
    setShowMessage(true);
    onToggle(thing.key);
  };
  const place = (thing: BagThing, x: number, y: number) => {
    setDragKey(null);
    if (thing.kind === 'item') {
      pack(thing);
      return;
    }
    const problem = dropProblem(thing, { x, y }, cells, cols, rows);
    if (problem) {
      setNotice(problem);
      playSfx('miss');
      return;
    }
    setNotice(null);
    setShowMessage(true);
    if (thing.inBag) onMove(thing.key, x, y);
    else onToggle(thing.key, { x, y });
  };
  return (
    <div class="nq-wmap" onClick={onClose}>
      <div
        class="nq-win nq-wmap-box nq-bag-window"
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('field.bagTitle')}
        tabindex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header class="nq-bag-header">
          <span class="nq-wmap-title">
            <MenuIcon name="party" />
            {t('field.bagTitle')}
          </span>
          <button type="button" class="nq-back" onClick={onClose}>
            × {t('ui.close')}
          </button>
        </header>
        <div class="nq-bag-body">
          <section
            class={`nq-bag-reserve ${canReturnItem ? 'nq-bag-return-ok' : ''}`}
            aria-label={t('field.bagOutside')}
            onDragOver={(e) => {
              if (canReturnItem) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              returnItem();
            }}
          >
            <p class="nq-party-sep nq-bag-sep">{t('field.bagOutside')}</p>
            <div class="nq-bag-filters" role="group" aria-label={displayText(t('field.bagFilter'))}>
              {['all', 'tool', 'equip', 'monster', 'storage'].map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={filter === key}
                  onClick={(event) => {
                    if (outside.includes(m) && key !== 'all' && category(m) !== key) {
                      pick(0, document.activeElement !== event.currentTarget);
                    }
                    setFilter(key);
                  }}
                >
                  <RubyLabel text={t(`field.bagFilter_${key}`)} />
                </button>
              ))}
            </div>
            <ul class="nq-bag-reserve-grid">
              {shown.length ? (
                shown.map(reserveTile)
              ) : (
                <li class="nq-party-none">{t('field.bagOutsideNone')}</li>
              )}
            </ul>
          </section>
          <section class="nq-bag-board">
            <p class="nq-party-sep nq-bag-sep">{t('field.bagFormation')}</p>
            {over && (
              <p class="nq-bag-capacity-warning" role="alert">
                {t('field.bagLayoutInvalid')}
              </p>
            )}
            <BagGrid
              cells={cells}
              cols={cols}
              rows={rows}
              byKey={byKey}
              selected={m}
              dragged={draggedThing}
              setDragKey={setDragKey}
              activateKey={activateKey}
              place={place}
              pack={pack}
            />
            <p class="nq-bag-place-hint">
              <RubyLabel text={t('field.bagPlaceHint')} />
            </p>
            <section
              class={`nq-bag-pouch ${draggedThing?.kind === 'item' ? 'nq-bag-return-ok' : ''}`}
              aria-label={t('field.bagBattleItems')}
              onDragOver={(e) => {
                if (draggedThing?.action === 'pack') e.preventDefault();
              }}
              onDrop={(e) => {
                if (draggedThing?.action === 'pack') {
                  e.preventDefault();
                  pack(draggedThing);
                }
              }}
            >
              <div class="nq-bag-pouch-heading">
                <p class="nq-party-sep nq-bag-sep">{t('field.bagBattleItems')}</p>
                {itemsInBag.length > 3 && (
                  <span class="nq-bag-pouch-controls">
                    <button
                      type="button"
                      aria-label={displayText(t('field.bagToolsPrevious'))}
                      onClick={() => pouchRef.current?.scrollBy({ left: -150 })}
                    >
                      <MenuIcon name="chevron" size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={displayText(t('field.bagToolsNext'))}
                      onClick={() => pouchRef.current?.scrollBy({ left: 150 })}
                    >
                      <MenuIcon name="chevron" size={16} />
                    </button>
                  </span>
                )}
              </div>
              <ul class="nq-bag-packed" ref={pouchRef}>
                {itemsInBag.length ? (
                  itemsInBag.map((x) => (
                    <li key={x.key}>
                      <button
                        type="button"
                        data-bag-key={x.key}
                        class={`nq-bag-packed-item ${x.key === m.key ? 'nq-focus' : ''}`}
                        aria-label={displayText(x.name)}
                        title={displayText(x.name)}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer?.setData('text/plain', x.key);
                          setDragKey(x.key);
                        }}
                        onDragEnd={() => setDragKey(null)}
                        onClick={() => activateKey(x.key)}
                      >
                        <Pic x={x} size={2} />
                        {x.count !== undefined && <span>×{x.count}</span>}
                      </button>
                    </li>
                  ))
                ) : (
                  <li class="nq-party-none">{t('field.bagPouchEmpty')}</li>
                )}
              </ul>
            </section>
          </section>
          <BagDetails
            m={m}
            message={notice ?? (showMessage ? message : null)}
            flashKey={flashKey}
            toggle={() => toggle()}
            leader={leader}
            evolve={evolve}
            onGrow={(key) => {
              setShowMessage(true);
              onGrow(key);
            }}
            onUse={(key) => {
              setShowMessage(true);
              onUse(key);
            }}
            onRosterRemove={(key) => {
              setShowMessage(true);
              onRosterRemove(key);
            }}
          />
        </div>
      </div>
    </div>
  );
}
