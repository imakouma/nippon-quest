import {
  walkTowns,
  townRoute,
  isWalkTown,
  usesWalkInDoors,
  type TownId,
} from '../../../src/shared/walkTowns';
import regionLabels from '../content/ja.json';
import { areas, travelGroup, travelGroups } from '../regions';
import { roomName } from './roomText';
import northern from '../content/northernRooms.json';
import { render } from 'preact';
import { VirtualStick } from '../../../src/ui/field/VirtualStick';
import { RubyLabel } from '../../../src/ui/RubyLabel';
import { displayText } from '../../../src/ui/ruby';
import { createFieldRenderer } from '../renderer';
import { FieldInput, swipeTurn } from '../input';
import { Walk, Orbit } from '../walk';
import { createKeepers } from './keeperMotion';
import labels from '../content/appleTown.json';
import { residentSpots } from './residents';
import { townPlan, type House } from './plan';
import { RoomCache, visitRoom } from './room';

function doorPosition(h: House) {
  if (h.z === 16 || h.z === 28 || h.z === 34)
    return {
      left: [14, 38, 62, 86][[11, 21, 30, 39].indexOf(h.x)] + '%',
      top: (h.z === 16 ? 16 : h.z === 28 ? 51 : 84) + '%',
    };
  const x =
    h.z === 7
      ? [10, 25, 40, 60, 75, 90][[6, 13, 20, 30, 37, 44].indexOf(h.x)]
      : [12, 33, 67, 88][[6, 13, 37, 44].indexOf(h.x)];
  return { left: x + '%', top: ({ 7: 11, 17: 35, 29: 64, 35: 88 } as Record<number, number>)[h.z] + '%' };
}

export function playTown(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, town: TownId) {
  const walkIn = usesWalkInDoors(town);
  const { homes, availableDoor, nearField, walkTown, townStart } = townPlan(town);
  const rooms = new RoomCache(homes);
  const field = '?region=' + town + '&spawn=from_town';
  const title = areas[town].area.town.name;
  const nextTown = (delta: number) =>
    townRoute(walkTowns[(walkTowns.indexOf(town) + delta + walkTowns.length) % walkTowns.length]!);
  const layer = document.getElementById('ui-layer')!;
  const query = new URLSearchParams(location.search);
  const direct = homes.find((h) => h.id === query.get('room'));
  document.title = canvas.ariaLabel = displayText(title);
  canvas.dataset.town = town === 'aomori' ? 'apple' : town;
  const newWalk = (start = townStart) =>
    new Walk(
      start,
      (_, p) => walkTown(p),
      () => 0,
    );
  let walk = newWalk(direct?.approach);
  const houses = homes.filter((h) => h.role === 'home');
  const orbit = new Orbit();
  const input = new FieldInput(orbit);
  const view = createFieldRenderer(canvas, context, orbit, undefined, town);
  const people = createKeepers(town, residentSpots(town));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  view.scene.add(people.root);
  let inside = false,
    map = false;
  const door = () => (!walk.moving ? availableDoor(walk.tile) : undefined);
  function toggleMap() {
    input.reset();
    map = !map;
    update();
    if (map)
      layer
        .querySelector<HTMLButtonElement>('.apple-directory header button')
        ?.focus({ preventScroll: true });
  }
  async function enter() {
    const house = door();
    if (inside || map || !house) return;
    inside = true;
    input.reset();
    update();
    await visitRoom(house, rooms);
    if (query.has('room')) {
      query.delete('room');
      history.replaceState(null, '', '?' + query.toString());
    }
    inside = false;
    input.reset();
    update();
  }
  function update() {
    const h = door();
    canvas.dataset.playerTile = walk.tile.x + ',' + walk.tile.z;
    const directory = map && (
      <section class="apple-directory" role="dialog" aria-label={displayText(labels.map)}>
        <header>
          <span class={town === 'aomori' ? 'apple-fruit' : 'apple-roof'} aria-hidden="true" />
          <a href={nextTown(-1)} aria-label={displayText(northern.previous)}>
            ◀
          </a>
          <label class="town-picker">
            <RubyLabel text={title} />
            <span aria-hidden="true">▾</span>
            <select
              aria-label={displayText(northern.choose)}
              onChange={(e) => {
                const id = e.currentTarget.value;
                if (isWalkTown(id) && id !== town) location.assign(townRoute(id));
              }}
            >
              {travelGroups.map((group) => (
                <optgroup label={displayText(regionLabels[group])}>
                  {walkTowns
                    .filter((id) => travelGroup(id) === group)
                    .map((id) => (
                      <option value={id} selected={town === id}>
                        {displayText(areas[id].area.name)} {displayText(areas[id].area.town.name)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <a href={nextTown(1)} aria-label={displayText(northern.next)}>
            ▶
          </a>
          <button onClick={toggleMap}>{labels.back}</button>
        </header>
        <div class="apple-plan">
          {homes.map((b) => (
            <button
              key={b.id}
              data-house={b.id}
              data-home={String(b.role === 'home')}
              aria-current={b === h ? 'location' : undefined}
              style={doorPosition(b)}
              aria-label={displayText(roomName(b)) + (b.role === 'home' ? ' ' + (houses.indexOf(b) + 1) : '')}
              onClick={() => {
                walk = newWalk(b.approach);
                orbit.home();
                toggleMap();
              }}
            >
              {b.role === 'home' ? (
                <>
                  <span class="apple-roof" aria-hidden="true" />
                  {houses.indexOf(b) + 1}
                </>
              ) : (
                <RubyLabel text={roomName(b)} />
              )}
            </button>
          ))}
        </div>
      </section>
    );
    render(
      inside ? null : (
        <div class="apple-controls">
          {map ? (
            directory
          ) : (
            <>
              <button class="apple-btn apple-map" onClick={toggleMap}>
                <span class={town === 'aomori' ? 'apple-fruit' : 'apple-roof'} aria-hidden="true" />
                <RubyLabel text={labels.map} />
              </button>
              <a
                href={field}
                class={nearField(walk.tile) ? 'apple-btn apple-action' : 'apple-btn apple-leave'}
              >
                <RubyLabel text={northern.to.replace('{place}', areas[town].area.name)} />
              </a>
              <VirtualStick label={labels.move} onDirection={input.stick} />
              {h && !walkIn && (
                <button class="apple-btn apple-action apple-enter" data-door={h.id} onClick={enter}>
                  <RubyLabel text={roomName(h)} /> {labels.enter}
                </button>
              )}
            </>
          )}
        </div>
      ),
      layer,
    );
  }
  window.addEventListener('keydown', (e) => {
    if (inside || e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLSelectElement) return;
    if (!map && input.key(e.code, true, e.repeat)) {
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyM' || (map && e.code === 'Escape')) toggleMap();
    else if (!map) {
      if (e.code === 'KeyQ' || e.code === 'KeyE') orbit.turn(e.code === 'KeyQ' ? -1 : 1);
      if (
        ['KeyZ', 'Space', 'Enter'].includes(e.code) &&
        !(e.target instanceof HTMLElement && e.target.closest('a,button'))
      ) {
        e.preventDefault();
        if (nearField(walk.tile) && !walk.moving) location.assign(field);
        else if (!walkIn) void enter();
      }
    }
  });
  window.addEventListener('keyup', (event) => input.key(event.code, false));
  window.addEventListener('blur', input.reset);
  document.addEventListener('visibilitychange', input.reset);
  let start: PointerEvent | undefined;
  canvas.addEventListener('pointerdown', (e) => {
    start = e;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!start || inside || map) return;
    const turn = swipeTurn(e.clientX - start.clientX, e.clientY - start.clientY);
    if (turn) orbit.turn(turn);
    start = undefined;
  });
  function nextDirection() {
    const direction = input.next();
    if (walkIn && direction === 'north' && door()) {
      void enter();
      return;
    }
    return direction;
  }
  function pose() {
    return { ...walk.position(), moving: walk.moving, phase: walk.phase, facing: walk.facing };
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !inside) rooms.release();
  });
  view.animate((now) => {
    if (inside) return;
    view.frame(now, pose(), (delta) => {
      const old = walk.tile,
        moving = walk.moving;
      if (!map) walk.advance(delta, nextDirection);
      if (old !== walk.tile || moving !== walk.moving) update();
      const { x, z } = walk.position();
      people.animate(now / 1000, x, z, reduced.matches);
      return pose();
    });
    if (!inside && !map && !document.hidden) rooms.approach(walk.tile.x, walk.tile.z);
  });
  update();
  if (direct) void enter();
}
