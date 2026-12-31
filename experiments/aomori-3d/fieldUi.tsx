import { render } from 'preact';
import '../../src/ui/app.css';
import { FieldHud } from '../../src/ui/field/FieldUi';
import { format, setDictionary, t } from '../../src/ui/i18n';
import dictionary from '../../content/i18n/ja.json';
import labels from './content/ja.json';
import { FieldInput, swipeTurn } from './input';
import { fieldMap } from './miniMap';
import { area, nearbyPlace, regionName } from './field';
import { TrialMenu, type Screen } from './trialMenu';
import { type Orbit, type Walk } from './walk';

export function mountFieldUi(
  canvas: HTMLCanvasElement,
  walk: Walk,
  orbit: Orbit,
  guide: { visible: boolean },
  setChest?: (x: number, z: number, opened: boolean) => void,
) {
  setDictionary(dictionary);
  const layer = document.getElementById('ui-layer')!;
  const input = new FieldInput(orbit);
  let screen: Screen = 'field';
  let swipe: { id: number; x: number; y: number } | undefined;
  let checkpoint: Walk['tile'] | undefined;
  let opener: HTMLButtonElement | null = null;
  const nearSign = () => nearbyPlace(walk.tile);

  const opened = new Set<string>();
  let reward: string | undefined;
  function inspect() {
    if (walk.moving) return;
    const chest = nearSign()?.treasure;
    reward = undefined;
    if (chest) {
      if (opened.has(chest.id)) reward = dictionary.field.chestEmpty;
      else {
        opened.add(chest.id);
        setChest?.(chest.x, chest.z, true);
        reward = format(dictionary.field.chestOpen, { item: chest.item, n: chest.quantity });
      }
    }
    show('sign');
  }

  function show(next: Screen) {
    if (screen === 'field') {
      opener = layer.querySelector(
        next === 'map' ? '.nq-mini' : next === 'sign' ? '.nq-context-action' : '.nq-fhud-btn',
      );
    }
    screen = next;
    input.reset();
    swipe = undefined;
    update();
    if (screen === 'field') opener?.focus({ preventScroll: true });
  }

  function update() {
    const place = nearSign();
    canvas.dataset.opened = String(opened.size);
    render(
      <>
        <div class="field-controls" hidden={screen !== 'field'}>
          <FieldHud
            map={fieldMap(walk.tile)}
            mapName={area.name}
            mapAreaName={regionName(walk.tile)}
            mapLabel={t('field.areaMapOpenFor', { area: regionName(walk.tile) })}
            menuLabel={t('field.menu')}
            onMenu={() => show('menu')}
            onMove={input.stick}
            onAreaMap={() => show('map')}
            onJournal={() => show('map')}
            action={
              place
                ? {
                    kind: 'inspect',
                    label:
                      place.treasure && !opened.has(place.treasure.id) ? labels.openChest : labels.inspect,
                    onActivate: inspect,
                  }
                : null
            }
          />
        </div>
        {screen !== 'field' && (
          <TrialMenu
            screen={screen}
            reward={reward}
            show={show}
            tile={walk.tile}
            orbit={orbit}
            grid={guide.visible}
            toggleGrid={() => {
              guide.visible = !guide.visible;
              update();
            }}
            remember={() => {
              checkpoint = walk.tile;
              update();
            }}
            restore={
              checkpoint && !walk.moving
                ? () => {
                    walk.tile = checkpoint!;
                    show('field');
                  }
                : undefined
            }
          />
        )}
      </>,
      layer,
    );
  }

  window.addEventListener('keydown', (e) => {
    if (screen !== 'field' || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented) return;
    if (input.key(e.code, true)) e.preventDefault();
    else if (e.code === 'KeyI') show('menu');
    else if (e.code === 'KeyM') show('map');
    else if (e.code === 'KeyQ') orbit.turn(-1);
    else if (e.code === 'KeyE') orbit.turn(1);
    else if (e.code === 'KeyR') orbit.home();
    else if (
      nearSign() &&
      ['Enter', 'Space', 'KeyZ'].includes(e.code) &&
      !(e.target instanceof HTMLButtonElement)
    ) {
      e.preventDefault();
      inspect();
    }
  });
  window.addEventListener('keyup', (e) => input.key(e.code, false));
  const reset = () => {
    input.reset();
    swipe = undefined;
  };
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  canvas.onpointerdown = (e) => {
    if (swipe || screen !== 'field' || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointerup = (e) => {
    if (swipe?.id !== e.pointerId) return;
    const turn = swipeTurn(e.clientX - swipe.x, e.clientY - swipe.y);
    swipe = undefined;
    if (turn) orbit.turn(turn);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (swipe?.id === e.pointerId) swipe = undefined;
  };

  const resize = () => {
    const scale = Math.min(layer.clientWidth / 960, layer.clientHeight / 540, 1.5);
    layer.style.setProperty('--fit', String(scale));
    update();
  };
  window.addEventListener('resize', resize);
  resize();
  return { update, next: () => (screen === 'field' ? input.next() : undefined) };
}
