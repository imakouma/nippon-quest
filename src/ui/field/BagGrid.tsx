import { t } from '../i18n';
import { MenuIcon } from '../MenuIcon';
import { displayText } from '../ruby';
import { Pic } from './BagVisuals';
import type { BagOverlayProps, BagThing } from './bagTypes';
import type { BagCell } from './bagLayout';

type Position = { x: number; y: number };
/** Preview the same footprint the board renders; the core validates the final placement. */
function placementCheck(thing: BagThing, cells: BagCell[], cols: number, rows: number) {
  if (thing.blockedReason) return () => thing.blockedReason;
  if (thing.kind === 'hero') return () => t('field.bagPlaceBlocked');
  if (thing.kind === 'item') return () => (thing.action === 'pack' ? null : t('field.bagStorageOnly'));
  const current = cells.find((cell) => cell.kind === 'item' && cell.key === thing.key);
  const size = current?.kind === 'item' ? current : (thing.size ?? { w: Math.max(1, thing.cost), h: 1 });
  return (pos: Position) => {
    if (pos.x < 0 || pos.y < 0 || pos.x + size.w > cols || pos.y + size.h > rows)
      return t('field.bagPlaceBlocked');
    if (
      cells.some(
        (cell) =>
          cell.kind === 'item' &&
          cell.key !== thing.key &&
          pos.x < cell.x + cell.w &&
          pos.x + size.w > cell.x &&
          pos.y < cell.y + cell.h &&
          pos.y + size.h > cell.y,
      )
    )
      return t('field.bagPlaceBlocked');
    return null;
  };
}

export function dropProblem(
  thing: BagThing,
  pos: Position,
  cells: BagCell[],
  cols: number,
  rows: number,
): string | null {
  return placementCheck(thing, cells, cols, rows)(pos) ?? null;
}

type Props = Pick<BagOverlayProps, 'cells' | 'cols' | 'rows'> & {
  byKey: Map<string, BagThing>;
  selected: BagThing;
  dragged?: BagThing;
  setDragKey: (key: string | null) => void;
  activateKey: (key: string) => void;
  place: (thing: BagThing, x: number, y: number) => void;
  pack: (thing: BagThing) => void;
};
export function BagGrid({
  cells,
  cols,
  rows,
  byKey,
  selected,
  dragged,
  setDragKey,
  activateKey,
  place,
  pack,
}: Props) {
  const candidate = dragged ?? selected;
  const check = placementCheck(candidate, cells, cols, rows);
  return (
    <div
      class="nq-bag-grid"
      role="group"
      aria-label={t('field.bagTitle')}
      style={{
        gridTemplateColumns: `repeat(${cols}, 64px)`,
        gridTemplateRows: `repeat(${rows}, 64px)`,
      }}
      onDragOver={(e) => {
        if (dragged?.action === 'pack') e.preventDefault();
      }}
      onDrop={(e) => {
        if (dragged?.action === 'pack') {
          e.preventDefault();
          pack(dragged);
        }
      }}
    >
      {cells.map((c, i) => {
        const thing = c.kind === 'item' ? byKey.get(c.key) : undefined;
        const possible = candidate.kind !== 'item' && !check(c);
        return (
          <button
            key={c.kind === 'item' ? c.key : `e${i}`}
            type="button"
            class={`nq-bag-cell ${thing ? `nq-bag-item nq-bag-${thing.kind}` : 'nq-bag-empty'} ${thing?.key === selected.key ? 'nq-focus' : possible ? 'nq-bag-drop-ok' : ''}`}
            style={{
              gridColumn: c.kind === 'item' ? `${c.x + 1} / span ${c.w}` : c.x + 1,
              gridRow: c.kind === 'item' ? `${c.y + 1} / span ${c.h}` : c.y + 1,
            }}
            data-bag-key={thing?.key}
            data-cell-x={c.x}
            data-cell-y={c.y}
            aria-label={thing ? displayText(thing.name) : t('field.bagEmptyCell')}
            draggable={!!thing && thing.kind !== 'hero'}
            onDragStart={(e) => {
              if (thing) {
                e.dataTransfer?.setData('text/plain', thing.key);
                setDragKey(thing.key);
              }
            }}
            onDragEnd={() => setDragKey(null)}
            onDragOver={(e) => {
              if (dragged) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const key = e.dataTransfer?.getData('text/plain');
              const x = key ? byKey.get(key) : dragged;
              if (x) place(x, c.x, c.y);
            }}
            onClick={() => (thing ? activateKey(thing.key) : place(selected, c.x, c.y))}
          >
            {thing ? (
              <>
                <Pic x={thing} size={2} />
                {thing.kind !== 'hero' && thing.key === selected.key && (
                  <span class="nq-bag-cursor">
                    <MenuIcon name="chevron" size={16} />
                  </span>
                )}
                {thing.leader && <span class="nq-bag-lead">{t('field.partyLeader')}</span>}
                {thing.evolve?.ok && thing.evolve.room && <span class="nq-bag-evo">★</span>}
              </>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
