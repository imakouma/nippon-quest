import { roomName, roomText } from './roomText';
import { render } from 'preact';
import { VirtualStick } from '../../../src/ui/field/VirtualStick';
import { RubyLabel } from '../../../src/ui/RubyLabel';
import { displayText } from '../../../src/ui/ruby';
import type { HeroAppearance } from '../../../src/rendering/characters';
import { FieldInput } from '../input';
import { Walk, Orbit, nextTile, directions } from '../walk';
import labels from '../content/appleTown.json';
import fieldLabels from '../content/ja.json';
import { entry, threshold, roomLayout, roomStep, furnishingsAt, type House } from './plan';
import { RoomCache } from './roomCache';
export { RoomCache };
import './room.css';

export type VisitResult = 'leave' | 'talk';
export function visitRoom(
  house: House,
  cache: RoomCache,
  options: {
    appearance?: HeroAppearance;
    signal?: AbortSignal;
    service?: boolean;
    shareMovementKeys?: boolean;
  } = {},
): Promise<VisitResult> {
  const { signal } = options;
  if (signal?.aborted) return Promise.resolve('leave');
  let view: ReturnType<RoomCache['open']> | undefined;
  let note = '';
  try {
    view = cache.open(house, options.appearance);
  } catch (error) {
    console.warn('[apple-room]', error);
    note = fieldLabels.noGraphics;
  }
  const room = view?.room ?? roomLayout(house);
  const input = new FieldInput(new Orbit());
  const walk = new Walk(
    entry,
    (_, p) => roomStep(room, p),
    () => 0,
  );
  const title = roomName(house);
  const dialog = document.createElement('dialog');
  dialog.className = 'apple-room';
  dialog.setAttribute('aria-label', displayText(title));
  const canvas = view?.canvas ?? document.createElement('canvas');
  canvas.dataset.town = house.town;
  canvas.dataset.room = house.id;
  canvas.dataset.roomTile = entry.x + ',' + entry.z;
  canvas.ariaLabel = displayText(title);
  const ui = document.createElement('div');
  ui.className = 'apple-controls';
  dialog.append(canvas, ui);
  document.body.append(dialog);
  dialog.showModal();

  return new Promise((resolve) => {
    let pending = 0,
      active = true;
    const listeners = new AbortController();
    const watch = { signal: listeners.signal };
    function close(result: VisitResult = 'leave') {
      if (!active) return;
      active = false;
      listeners.abort();
      signal?.removeEventListener('abort', cancel);
      cancelAnimationFrame(pending);
      input.reset();
      render(null, ui);
      canvas.remove();
      if (document.hidden || signal?.aborted || view?.lost()) cache.release();
      dialog.close();
      dialog.remove();
      resolve(result);
    }
    const cancel = () => close();
    const nearby = () =>
      furnishingsAt(room, nextTile(walk.tile, walk.facing)) ??
      Object.values(directions)
        .map((d) => furnishingsAt(room, { x: walk.tile.x + d.x, z: walk.tile.z + d.z }))
        .find(Boolean);
    const atDesk = () => ['keeper', 'counter'].includes(nearby()?.kind ?? '');
    function interact() {
      if (!view) {
        close();
        return;
      }
      input.reset();
      if (note) note = '';
      else {
        const piece = nearby()?.kind;
        if (!piece || walk.moving) return;
        if ((piece === 'keeper' || piece === 'counter') && options.service) {
          close('talk');
          return;
        }
        note = roomText(house, piece);
      }
      update();
    }
    function update() {
      render(
        <>
          <div class="apple-caption">
            <span class={house.town === 'aomori' ? 'apple-fruit' : 'apple-roof'} aria-hidden="true" />
            <RubyLabel text={title} />
          </div>
          <button class="apple-btn apple-leave" onClick={cancel}>
            <span aria-hidden="true">↩</span> {labels.exit}
          </button>
          {!note && <VirtualStick label={labels.move} onDirection={input.stick} />}
          {!note && nearby() && (
            <button class="apple-btn apple-action" onClick={interact}>
              {atDesk() ? labels.talk : labels.inspect}
            </button>
          )}
          {note && (
            <button class="apple-message" onClick={interact}>
              <RubyLabel text={note} />
              <span aria-hidden="true">▼</span>
            </button>
          )}
        </>,
        ui,
      );
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      const down = e.type === 'keydown';
      if (e.code === 'Tab') return;
      const movement = !note && input.key(e.code, down, e.repeat);
      if (!movement && !['Escape', 'KeyX', 'KeyZ', 'Enter', 'Space'].includes(e.code)) return;
      // The paused field tracks held movement and waits for release before accepting another step.
      if (movement && options.shareMovementKeys) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (!down || e.repeat || movement) return;
      if (e.code === 'Escape' || e.code === 'KeyX') {
        if (note && view) interact();
        else close();
      } else if (
        e.target instanceof HTMLButtonElement &&
        e.target.matches(':focus-visible') &&
        e.code !== 'KeyZ'
      )
        e.target.click();
      else interact();
    };
    window.addEventListener('keydown', onKey, { ...watch, capture: true });
    window.addEventListener('keyup', onKey, { ...watch, capture: true });
    window.addEventListener('blur', input.reset, watch);
    document.addEventListener('visibilitychange', input.reset, watch);
    dialog.addEventListener('cancel', cancel, watch);
    canvas.addEventListener(
      'click',
      (event) => {
        if (note) {
          interact();
          return;
        }
        if (view?.atExit(event)) close();
      },
      watch,
    );
    signal?.addEventListener('abort', cancel, { once: true });
    let last = performance.now();
    let first = true;
    function draw(now: number) {
      if (!active || !view) return;
      const old = walk.tile,
        face = walk.facing;
      walk.advance(Math.min(64, now - last), () =>
        note || (walk.tile.x === threshold.x && walk.tile.z === threshold.z) ? undefined : input.next(),
      );
      last = now;
      if (old !== walk.tile || face !== walk.facing) {
        const { x, z } = walk.tile;
        if (x === threshold.x && z === threshold.z) {
          close();
          return;
        }
        canvas.dataset.roomTile = x + ',' + z;
        update();
      }
      view.frame(now, walk, first);
      first = false;
      pending = requestAnimationFrame(draw);
    }
    update();
    dialog.focus({ preventScroll: true });
    draw(last);
  });
}
